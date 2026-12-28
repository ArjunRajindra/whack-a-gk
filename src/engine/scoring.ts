import { GameMode, MoleOption } from './types';

export const MODE_POINTS_PER_QUESTION: Record<GameMode, number> = {
  question: 12,
  surprise: 1,
};

export function calculateTargetHitPoints(
  targetCount: number,
  pointsPerQuestion = MODE_POINTS_PER_QUESTION.question,
): number {
  if (targetCount <= 0) {
    throw new Error(`targetCount must be >= 1, received ${targetCount}`);
  }
  const raw = pointsPerQuestion / targetCount;
  return Number.isInteger(raw) ? raw : Number(raw.toFixed(2));
}

export function calculateWrongHitPenalty(
  pointsPerQuestion = MODE_POINTS_PER_QUESTION.question,
): number {
  return -pointsPerQuestion;
}

export interface RoundEvaluation {
  targetsHit: number;
  wrongHits: number;
  missedTargets: number;
  pointsEarned: number;
  allTargetsCleared: boolean;
}

export function evaluateRoundOutcome(
  whackedOptionIds: readonly string[],
  options: readonly MoleOption[],
  pointsPerQuestion = MODE_POINTS_PER_QUESTION.question,
): RoundEvaluation {
  const optionById = new Map(options.map((opt) => [opt.id, opt]));
  const uniqueWhacked = new Set(whackedOptionIds);

  const totalTargets = options.filter((opt) => opt.isTarget).length;
  const perTarget = calculateTargetHitPoints(totalTargets, pointsPerQuestion);
  const wrongPenalty = calculateWrongHitPenalty(pointsPerQuestion);

  let targetsHit = 0;
  let wrongHits = 0;

  for (const id of uniqueWhacked) {
    const opt = optionById.get(id);
    if (!opt) continue;
    if (opt.isTarget) {
      targetsHit += 1;
    } else {
      wrongHits += 1;
    }
  }

  const missedTargets = Math.max(0, totalTargets - targetsHit);
  const rawScore = targetsHit * perTarget + wrongHits * wrongPenalty;
  const pointsEarned = Number.isInteger(rawScore)
    ? rawScore
    : Number(rawScore.toFixed(2));

  return {
    targetsHit,
    wrongHits,
    missedTargets,
    pointsEarned,
    allTargetsCleared: targetsHit === totalTargets,
  };
}
