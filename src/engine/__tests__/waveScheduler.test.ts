import { describe, expect, it } from 'vitest';
import { createRng } from '../rng';
import { MoleOption } from '../types';
import { buildRoundWaves } from '../waveScheduler';

function makeOptions(count: number): MoleOption[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `opt-${i}`,
    text: `Option ${i}`,
    isTrueMember: i === 0,
    isTarget: i === 0,
    isClosestDecoy: false,
  }));
}

describe('buildRoundWaves', () => {
  it('assigns every option to exactly one wave of size 1 or 2', () => {
    for (const count of [3, 4, 5]) {
      for (let seed = 1; seed <= 20; seed++) {
        const options = makeOptions(count);
        const waves = buildRoundWaves(options, createRng(seed));

        expect(waves.length).toBeGreaterThanOrEqual(2);
        const seen = new Set<string>();
        for (const wave of waves) {
          expect([1, 2]).toContain(wave.optionIds.length);
          for (const id of wave.optionIds) {
            expect(seen.has(id)).toBe(false);
            seen.add(id);
          }
        }
        expect(seen.size).toBe(count);
      }
    }
  });
});
