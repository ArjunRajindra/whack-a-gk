import { getRoundDifficultyParams } from './difficulty';
import { createRng, shuffle } from './rng';
import {
  GeneratedRound,
  ListDecoy,
  ListQuestionTemplate,
  MatchConfig,
  MoleOption,
  RoundDifficultyParams,
  RoundPolarity,
} from './types';

export interface QuestionSource {
  id: string;
  buildRounds(
    config: MatchConfig,
    seenIds: readonly string[],
  ): { rounds: GeneratedRound[]; newlySelectedIds: string[]; exhaustedBag: boolean };
}

function pickDecoys(
  decoys: readonly ListDecoy[],
  count: number,
  closestDecoyWeight: number,
  rng: () => number,
): ListDecoy[] {
  const closest = shuffle(
    decoys.filter((d) => d.closestDecoy),
    rng,
  );
  const standard = shuffle(
    decoys.filter((d) => !d.closestDecoy),
    rng,
  );

  const picked: ListDecoy[] = [];
  while (picked.length < count && (closest.length > 0 || standard.length > 0)) {
    const preferClosest = rng() < closestDecoyWeight;
    if (preferClosest && closest.length > 0) {
      picked.push(closest.shift()!);
    } else if (standard.length > 0) {
      picked.push(standard.shift()!);
    } else if (closest.length > 0) {
      picked.push(closest.shift()!);
    }
  }
  return picked;
}

export function instantiateRound(
  template: ListQuestionTemplate,
  roundIndex: number,
  params: RoundDifficultyParams,
  rng: () => number,
): GeneratedRound {
  const polarity: RoundPolarity = rng() < params.redChance ? 'avoid' : 'hit';

  const maxTrue = Math.min(template.members.length, params.moleCount - 1);
  const minTrue = Math.max(1, params.moleCount - template.decoys.length);

  if (minTrue > maxTrue) {
    throw new Error(
      `Template "${template.id}" lacks enough items for ${params.moleCount} moles`,
    );
  }

  // Pick a random number of true options so target counts stay unpredictable and hidden.
  const trueCount =
    minTrue + Math.floor(rng() * (maxTrue - minTrue + 1));
  const falseCount = params.moleCount - trueCount;

  const chosenMembers = shuffle(template.members, rng).slice(0, trueCount);
  const chosenDecoys = pickDecoys(
    template.decoys,
    falseCount,
    params.closestDecoyWeight,
    rng,
  );

  const rawOptions: Omit<MoleOption, 'id'>[] = [
    ...chosenMembers.map((text) => ({
      text,
      isTrueMember: true,
      isTarget: polarity === 'hit',
      isClosestDecoy: false,
    })),
    ...chosenDecoys.map((decoy) => ({
      text: decoy.text,
      isTrueMember: false,
      isTarget: polarity === 'avoid',
      isClosestDecoy: Boolean(decoy.closestDecoy),
    })),
  ];

  const options: MoleOption[] = shuffle(rawOptions, rng).map((opt, idx) => ({
    ...opt,
    id: `r${roundIndex}-m${idx}`,
  }));

  const targetCount = options.filter((o) => o.isTarget).length;

  return {
    roundIndex,
    templateId: template.id,
    prompt: template.prompt,
    category: template.category,
    region: template.region,
    questionDifficulty: template.difficulty,
    polarity,
    timerSeconds: params.timerSeconds,
    introFreezeMs: params.introFreezeMs,
    waveDwellMs: params.waveDwellMs,
    moleCount: params.moleCount,
    options,
    targetCount,
    explanation: template.explanation,
  };
}

function selectTemplateForRound(
  availablePool: ListQuestionTemplate[],
  params: RoundDifficultyParams,
  rng: () => number,
): ListQuestionTemplate {
  const viable = availablePool.filter(
    (t) =>
      t.members.length >= 1 &&
      t.decoys.length >= 1 &&
      t.members.length + t.decoys.length >= params.moleCount,
  );

  const pool = viable.length > 0 ? viable : availablePool;

  for (const diff of params.preferredDifficulties) {
    const matching = pool.filter((t) => t.difficulty === diff);
    if (matching.length > 0) {
      const idx = Math.floor(rng() * matching.length);
      return matching[idx];
    }
  }

  const fallbackIdx = Math.floor(rng() * pool.length);
  return pool[fallbackIdx];
}

export function buildMatchRounds(
  templates: readonly ListQuestionTemplate[],
  config: MatchConfig,
  seenIds: readonly string[],
): { rounds: GeneratedRound[]; newlySelectedIds: string[]; exhaustedBag: boolean } {
  const rng = createRng(config.seed);

  const filtered = templates.filter((t) =>
    config.regionFilter === 'all' ? true : t.region === config.regionFilter,
  );

  if (filtered.length === 0) {
    throw new Error(`No question templates match region "${config.regionFilter}"`);
  }

  const seenSet = new Set(seenIds);
  let unseenPool = shuffle(
    filtered.filter((t) => !seenSet.has(t.id)),
    rng,
  );
  let exhaustedBag = false;

  if (unseenPool.length === 0) {
    unseenPool = shuffle(filtered, rng);
    exhaustedBag = true;
  }

  const rounds: GeneratedRound[] = [];
  const newlySelectedIds: string[] = [];
  const usedInMatch = new Set<string>();

  for (let i = 0; i < config.totalQuestions; i++) {
    const params = getRoundDifficultyParams(
      config.difficulty,
      i,
      config.totalQuestions,
      config.escalateOverTime,
    );

    if (unseenPool.length === 0) {
      // Bag exhausted mid-match: refill with items not yet used in this match.
      unseenPool = shuffle(
        filtered.filter((t) => !usedInMatch.has(t.id)),
        rng,
      );
      exhaustedBag = true;
      if (unseenPool.length === 0) {
        // Pool smaller than totalQuestions: allow repeating only as last resort.
        unseenPool = shuffle(filtered, rng);
      }
    }

    const chosen = selectTemplateForRound(unseenPool, params, rng);
    unseenPool = unseenPool.filter((t) => t.id !== chosen.id);
    usedInMatch.add(chosen.id);
    newlySelectedIds.push(chosen.id);

    rounds.push(instantiateRound(chosen, i, params, rng));
  }

  return { rounds, newlySelectedIds, exhaustedBag };
}

export function createListQuestionSource(
  templates: readonly ListQuestionTemplate[],
): QuestionSource {
  return {
    id: 'handcrafted-lists',
    buildRounds: (config, seenIds) => buildMatchRounds(templates, config, seenIds),
  };
}
