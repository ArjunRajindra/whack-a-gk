export type GameMode = 'question' | 'surprise';

export type PlayerMode = 'solo' | 'local-2p';

export type DifficultyPreset = 'easy' | 'medium' | 'hard';

export type RoundPolarity = 'hit' | 'avoid';

export type GkCategory =
  | 'science'
  | 'geography'
  | 'history'
  | 'math'
  | 'culture'
  | 'india-gk';

export type GkRegion = 'global' | 'india';

export type RegionFilter = 'all' | GkRegion;

export interface ListDecoy {
  text: string;
  closestDecoy?: boolean;
}

export interface ListQuestionTemplate {
  id: string;
  prompt: string;
  category: GkCategory;
  region: GkRegion;
  difficulty: DifficultyPreset;
  members: string[];
  decoys: ListDecoy[];
  explanation: string;
}

export interface MoleOption {
  id: string;
  text: string;
  isTrueMember: boolean;
  isTarget: boolean;
  isClosestDecoy: boolean;
}

export interface GeneratedRound {
  roundIndex: number;
  templateId: string;
  prompt: string;
  category: GkCategory;
  region: GkRegion;
  questionDifficulty: DifficultyPreset;
  polarity: RoundPolarity;
  timerSeconds: number;
  introFreezeMs: number;
  waveDwellMs: number;
  moleCount: 3 | 4 | 5;
  options: MoleOption[];
  targetCount: number;
  explanation: string;
}

export interface RoundDifficultyParams {
  timerSeconds: number;
  introFreezeMs: number;
  waveDwellMs: number;
  moleCount: 3 | 4 | 5;
  redChance: number;
  closestDecoyWeight: number;
  preferredDifficulties: DifficultyPreset[];
}

export interface MatchConfig {
  mode: GameMode;
  playerMode: PlayerMode;
  difficulty: DifficultyPreset;
  escalateOverTime: boolean;
  regionFilter: RegionFilter;
  totalQuestions: number;
  manualLaunch: boolean;
  seed: number;
}

export interface RoundResult {
  round: GeneratedRound;
  whackedIds: string[];
  targetsHit: number;
  wrongHits: number;
  missedTargets: number;
  pointsEarned: number;
  elapsedMs: number;
  endedBy: 'cleared' | 'timeout';
}

export interface MatchSummary {
  config: MatchConfig;
  results: RoundResult[];
  totalScore: number;
  maxPossibleScore: number;
  accuracyPercent: number;
  averageReactionMs: number;
  bestStreak: number;
  isNewHighScore: boolean;
}

export interface PlayerPreferences {
  difficulty: DifficultyPreset;
  escalateOverTime: boolean;
  regionFilter: RegionFilter;
  manualLaunch: boolean;
  muted: boolean;
}
