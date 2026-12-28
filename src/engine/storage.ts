import { DifficultyPreset, GameMode, PlayerPreferences } from './types';

const SEEN_KEY = 'whack-a-gk:v1:seen';
const HIGH_SCORES_KEY = 'whack-a-gk:v1:high-scores';
const PREFS_KEY = 'whack-a-gk:v1:prefs';

const DEFAULT_PREFS: PlayerPreferences = {
  difficulty: 'medium',
  escalateOverTime: true,
  regionFilter: 'all',
  manualLaunch: false,
  muted: false,
};

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadSeenIds(): string[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(SEEN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveSeenIds(ids: readonly string[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(SEEN_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota issues cleanly.
  }
}

export function clearSeenIds(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(SEEN_KEY);
  } catch {
    // Ignore
  }
}

export function makeHighScoreKey(
  mode: GameMode,
  difficulty: DifficultyPreset,
  escalateOverTime: boolean,
): string {
  return `${mode}:${difficulty}:${escalateOverTime ? 'esc' : 'flat'}`;
}

export function loadHighScores(): Record<string, number> {
  const storage = getStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(HIGH_SCORES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getHighScore(
  mode: GameMode,
  difficulty: DifficultyPreset,
  escalateOverTime: boolean,
): number {
  const scores = loadHighScores();
  return scores[makeHighScoreKey(mode, difficulty, escalateOverTime)] ?? 0;
}

export function recordHighScore(
  mode: GameMode,
  difficulty: DifficultyPreset,
  escalateOverTime: boolean,
  score: number,
): boolean {
  const storage = getStorage();
  const key = makeHighScoreKey(mode, difficulty, escalateOverTime);
  const scores = loadHighScores();
  const prev = scores[key] ?? -Infinity;
  const isNew = score > prev && score > 0;
  if (isNew && storage) {
    try {
      storage.setItem(
        HIGH_SCORES_KEY,
        JSON.stringify({ ...scores, [key]: score }),
      );
    } catch {
      // Ignore
    }
  }
  return isNew;
}

export function loadPreferences(): PlayerPreferences {
  const storage = getStorage();
  if (!storage) return DEFAULT_PREFS;
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: PlayerPreferences): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}
