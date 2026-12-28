import { describe, expect, it } from 'vitest';
import { HANDCRAFTED_LIST_QUESTIONS } from '../../data/handcraftedLists';
import { buildMatchRounds } from '../questionGenerator';
import { DifficultyPreset, MatchConfig } from '../types';

function makeConfig(
  overrides: Partial<MatchConfig> = {},
): MatchConfig {
  return {
    mode: 'question',
    playerMode: 'solo',
    difficulty: 'medium',
    escalateOverTime: true,
    regionFilter: 'all',
    totalQuestions: 10,
    manualLaunch: false,
    seed: 12345,
    ...overrides,
  };
}

describe('questionGenerator', () => {
  it('generates valid rounds with 1..(moleCount-1) targets across seeds and presets', () => {
    const presets: DifficultyPreset[] = ['easy', 'medium', 'hard'];

    for (const difficulty of presets) {
      for (let seed = 1; seed <= 25; seed++) {
        const { rounds } = buildMatchRounds(
          HANDCRAFTED_LIST_QUESTIONS,
          makeConfig({ difficulty, seed }),
          [],
        );

        expect(rounds).toHaveLength(10);
        const templateIds = new Set(rounds.map((r) => r.templateId));
        expect(templateIds.size).toBe(10);

        for (const round of rounds) {
          expect([3, 4, 5]).toContain(round.moleCount);
          expect(round.options).toHaveLength(round.moleCount);
          expect(round.targetCount).toBeGreaterThanOrEqual(1);
          expect(round.targetCount).toBeLessThanOrEqual(round.moleCount - 1);

          const uniqueTexts = new Set(round.options.map((o) => o.text));
          expect(uniqueTexts.size).toBe(round.moleCount);

          const computedTargets = round.options.filter((o) =>
            round.polarity === 'hit' ? o.isTrueMember : !o.isTrueMember,
          ).length;
          expect(computedTargets).toBe(round.targetCount);
        }
      }
    }
  });

  it('produces identical matches for identical seeds (multiplayer readiness)', () => {
    const a = buildMatchRounds(
      HANDCRAFTED_LIST_QUESTIONS,
      makeConfig({ seed: 98765 }),
      [],
    );
    const b = buildMatchRounds(
      HANDCRAFTED_LIST_QUESTIONS,
      makeConfig({ seed: 98765 }),
      [],
    );
    expect(a.rounds).toEqual(b.rounds);
  });

  it('avoids previously seen questions until the bag is exhausted', () => {
    const first = buildMatchRounds(
      HANDCRAFTED_LIST_QUESTIONS,
      makeConfig({ seed: 111 }),
      [],
    );
    const second = buildMatchRounds(
      HANDCRAFTED_LIST_QUESTIONS,
      makeConfig({ seed: 222 }),
      first.newlySelectedIds,
    );

    const overlap = second.newlySelectedIds.filter((id) =>
      first.newlySelectedIds.includes(id),
    );
    expect(overlap).toHaveLength(0);
    expect(second.exhaustedBag).toBe(false);
  });
});
