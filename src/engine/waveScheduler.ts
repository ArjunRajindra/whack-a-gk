import { shuffle } from './rng';
import { MoleOption } from './types';

export interface MoleWave {
  optionIds: string[];
}

/**
 * Builds Phase B waves (second appearance for each mole) in random groups of 1 or 2.
 * Combined with Phase A (all moles popping out together at start), every mole appears twice.
 */
export function buildRoundWaves(
  options: readonly MoleOption[],
  rng: () => number,
): MoleWave[] {
  const remaining = shuffle(
    options.map((o) => o.id),
    rng,
  );
  const waves: MoleWave[] = [];

  while (remaining.length > 0) {
    if (remaining.length === 1) {
      waves.push({ optionIds: [remaining.shift()!] });
    } else {
      const takePair = rng() < 0.55;
      const count = takePair ? 2 : 1;
      waves.push({ optionIds: remaining.splice(0, count) });
    }
  }

  return waves;
}
