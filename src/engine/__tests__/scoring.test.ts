import { describe, expect, it } from 'vitest';
import {
  calculateTargetHitPoints,
  calculateWrongHitPenalty,
  evaluateRoundOutcome,
} from '../scoring';
import { MoleOption } from '../types';

function makeOptions(targetCount: number, totalCount: number): MoleOption[] {
  return Array.from({ length: totalCount }, (_, i) => ({
    id: `opt-${i}`,
    text: `Option ${i}`,
    isTrueMember: i < targetCount,
    isTarget: i < targetCount,
    isClosestDecoy: false,
  }));
}

describe('Mode 1 12-point scoring', () => {
  it('yields whole-number payouts for 1, 2, 3, and 4 targets', () => {
    expect(calculateTargetHitPoints(1, 12)).toBe(12);
    expect(calculateTargetHitPoints(2, 12)).toBe(6);
    expect(calculateTargetHitPoints(3, 12)).toBe(4);
    expect(calculateTargetHitPoints(4, 12)).toBe(3);
  });

  it('supports Mode 2 base 1-point scale', () => {
    expect(calculateTargetHitPoints(2, 1)).toBe(0.5);
    expect(calculateTargetHitPoints(3, 1)).toBe(0.33);
    expect(calculateWrongHitPenalty(1)).toBe(-1);
  });

  it('awards +12 when all targets are hit with zero wrong hits', () => {
    for (const total of [3, 4, 5]) {
      for (let targets = 1; targets < total; targets++) {
        const options = makeOptions(targets, total);
        const targetIds = options.filter((o) => o.isTarget).map((o) => o.id);
        const res = evaluateRoundOutcome(targetIds, options, 12);
        expect(res.pointsEarned).toBe(12);
        expect(res.allTargetsCleared).toBe(true);
        expect(res.missedTargets).toBe(0);
      }
    }
  });

  it('never earns positive points when whacking every mole', () => {
    for (const total of [3, 4, 5]) {
      for (let targets = 1; targets < total; targets++) {
        const options = makeOptions(targets, total);
        const allIds = options.map((o) => o.id);
        const res = evaluateRoundOutcome(allIds, options, 12);
        expect(res.pointsEarned).toBeLessThanOrEqual(0);
      }
    }
  });

  it('deduplicates repeated whacks on the same option', () => {
    const options = makeOptions(2, 4);
    const res = evaluateRoundOutcome(['opt-0', 'opt-0', 'opt-2'], options, 12);
    expect(res.targetsHit).toBe(1);
    expect(res.wrongHits).toBe(1);
    expect(res.pointsEarned).toBe(-6);
  });
});
