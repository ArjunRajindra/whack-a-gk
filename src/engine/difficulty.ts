import { DifficultyPreset, RoundDifficultyParams } from './types';

interface BaseDifficultyProfile {
  baseTimerSeconds: number;
  minTimerSeconds: number;
  introFreezeMs: number;
  baseWaveDwellMs: number;
  minWaveDwellMs: number;
  baseMoleCount: 3 | 4 | 5;
  escalatedMoleCount: 3 | 4 | 5;
  escalateMoleAtProgress: number;
  baseRedChance: number;
  baseClosestDecoyWeight: number;
  earlyDifficulties: DifficultyPreset[];
  lateDifficulties: DifficultyPreset[];
}

const PROFILES: Record<DifficultyPreset, BaseDifficultyProfile> = {
  easy: {
    baseTimerSeconds: 10,
    minTimerSeconds: 9,
    introFreezeMs: 1800,
    baseWaveDwellMs: 1650,
    minWaveDwellMs: 1500,
    baseMoleCount: 5,
    escalatedMoleCount: 5,
    escalateMoleAtProgress: 0.6,
    baseRedChance: 0.2,
    baseClosestDecoyWeight: 0.15,
    earlyDifficulties: ['easy'],
    lateDifficulties: ['easy', 'medium'],
  },
  medium: {
    baseTimerSeconds: 8.5,
    minTimerSeconds: 7.5,
    introFreezeMs: 1750,
    baseWaveDwellMs: 1450,
    minWaveDwellMs: 1350,
    baseMoleCount: 5,
    escalatedMoleCount: 5,
    escalateMoleAtProgress: 0.6,
    baseRedChance: 0.4,
    baseClosestDecoyWeight: 0.55,
    earlyDifficulties: ['easy', 'medium'],
    lateDifficulties: ['medium', 'hard'],
  },
  hard: {
    baseTimerSeconds: 7.5,
    minTimerSeconds: 6.5,
    introFreezeMs: 1550,
    baseWaveDwellMs: 1300,
    minWaveDwellMs: 1200,
    baseMoleCount: 5,
    escalatedMoleCount: 5,
    escalateMoleAtProgress: 0.4,
    baseRedChance: 0.5,
    baseClosestDecoyWeight: 0.85,
    earlyDifficulties: ['medium', 'hard'],
    lateDifficulties: ['hard', 'medium'],
  },
};

export function getRoundDifficultyParams(
  preset: DifficultyPreset,
  roundIndex: number,
  totalQuestions: number,
  escalateOverTime: boolean,
): RoundDifficultyParams {
  const profile = PROFILES[preset];
  const progress =
    !escalateOverTime || totalQuestions <= 1
      ? 0
      : Math.min(1, Math.max(0, roundIndex / (totalQuestions - 1)));

  const timerSeconds = Number(
    (
      profile.baseTimerSeconds -
      (profile.baseTimerSeconds - profile.minTimerSeconds) * progress
    ).toFixed(1),
  );

  const moleCount =
    escalateOverTime && progress >= profile.escalateMoleAtProgress
      ? profile.escalatedMoleCount
      : profile.baseMoleCount;

  const redChance = Math.min(0.65, profile.baseRedChance + 0.15 * progress);
  const closestDecoyWeight = Math.min(
    1,
    profile.baseClosestDecoyWeight + 0.25 * progress,
  );

  const preferredDifficulties =
    escalateOverTime && progress >= 0.5
      ? profile.lateDifficulties
      : profile.earlyDifficulties;

  const waveDwellMs = Math.round(
    profile.baseWaveDwellMs -
      (profile.baseWaveDwellMs - profile.minWaveDwellMs) * progress,
  );

  return {
    timerSeconds,
    introFreezeMs: profile.introFreezeMs,
    waveDwellMs,
    moleCount,
    redChance,
    closestDecoyWeight,
    preferredDifficulties,
  };
}
