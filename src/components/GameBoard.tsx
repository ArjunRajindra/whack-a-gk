import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRng, shuffle } from '../engine/rng';
import {
  calculateTargetHitPoints,
  calculateWrongHitPenalty,
  evaluateRoundOutcome,
  MODE_POINTS_PER_QUESTION,
} from '../engine/scoring';
import { GeneratedRound, MoleOption, RoundResult } from '../engine/types';
import { buildRoundWaves } from '../engine/waveScheduler';
import { soundFx } from '../utils/sound';
import { BurrowSlot, FloatingPopup } from './BurrowSlot';
import { MoleVisualState } from './MoleCharacter';

const TOTAL_HOLES = 5;
const INTRO_GAP_MS = 220;
const WAVE_GAP_MS = 180;

interface GameBoardProps {
  rounds: GeneratedRound[];
  manualLaunch: boolean;
  onCompleteMatch: (results: RoundResult[]) => void;
  onExitMatch: () => void;
}

type RoundPhase = 'ready' | 'active' | 'reveal';

const REVEAL_AUTO_MS = 2300;
const POINTS_PER_Q = MODE_POINTS_PER_QUESTION.question;

export function GameBoard({
  rounds,
  manualLaunch,
  onCompleteMatch,
  onExitMatch,
}: GameBoardProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<RoundPhase>(
    manualLaunch ? 'ready' : 'active',
  );
  const [whackedIds, setWhackedIds] = useState<string[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [elapsedActiveMs, setElapsedActiveMs] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [whackBursts, setWhackBursts] = useState<
    Record<string, 'target' | 'wrong'>
  >({});
  const [popups, setPopups] = useState<Record<string, FloatingPopup>>({});

  const totalMatchMs = useMemo(
    () => rounds.reduce((sum, r) => sum + r.timerSeconds * 1000, 0),
    [rounds],
  );
  const [matchRemainingMs, setMatchRemainingMs] = useState(totalMatchMs);

  const matchStartRef = useRef<number>(performance.now());
  const roundStartRef = useRef<number>(performance.now());
  const phaseLockRef = useRef<RoundPhase>(phase);
  const resultsRef = useRef<RoundResult[]>(results);
  const whackedIdsRef = useRef<string[]>(whackedIds);
  const matchEndedRef = useRef(false);
  const fxTimersRef = useRef<number[]>([]);

  phaseLockRef.current = phase;
  resultsRef.current = results;
  whackedIdsRef.current = whackedIds;

  const round = rounds[roundIdx];
  const totalMs = round.timerSeconds * 1000;
  const introFreezeMs = round.introFreezeMs ?? 1750;
  const waveDwellMs = round.waveDwellMs ?? 2100;

  const runningScore = results.reduce((sum, r) => sum + r.pointsEarned, 0);
  const liveEval = evaluateRoundOutcome(whackedIds, round.options, POINTS_PER_Q);
  const displayScore =
    phase === 'reveal' ? runningScore : runningScore + liveEval.pointsEarned;

  // Map this round's 3-5 options onto the fixed 5 holes deterministically.
  const holeAssignments = useMemo<(MoleOption | null)[]>(() => {
    const rng = createRng(
      (round.roundIndex + 1) * 7919 + round.options.length * 131,
    );
    const chosenSlots = shuffle([0, 1, 2, 3, 4], rng)
      .slice(0, round.options.length)
      .sort((a, b) => a - b);

    const slots: (MoleOption | null)[] = Array(TOTAL_HOLES).fill(null);
    chosenSlots.forEach((slotIdx, optIdx) => {
      slots[slotIdx] = round.options[optIdx];
    });
    return slots;
  }, [round]);

  // Phase B waves: each mole appears a second time in random singles or pairs.
  const waves = useMemo(() => {
    const rng = createRng(
      (round.roundIndex + 1) * 4099 + round.targetCount * 97,
    );
    return buildRoundWaves(round.options, rng);
  }, [round]);

  // Determine which option IDs are currently popped up during active phase.
  const { isFrozen, remainingMs, visibleOptionIds } = useMemo(() => {
    if (phase !== 'active') {
      return {
        isFrozen: false,
        remainingMs:
          phase === 'ready' ? totalMs : Math.max(0, totalMs - Math.max(0, elapsedActiveMs - introFreezeMs)),
        visibleOptionIds: new Set<string>(),
      };
    }

    if (elapsedActiveMs < introFreezeMs) {
      return {
        isFrozen: true,
        remainingMs: totalMs,
        visibleOptionIds: new Set(round.options.map((o) => o.id)),
      };
    }

    const postFreezeMs = elapsedActiveMs - introFreezeMs;
    const rem = Math.max(0, totalMs - postFreezeMs);

    if (postFreezeMs < INTRO_GAP_MS) {
      return {
        isFrozen: false,
        remainingMs: rem,
        visibleOptionIds: new Set<string>(),
      };
    }

    const waveTime = postFreezeMs - INTRO_GAP_MS;
    const stride = waveDwellMs + WAVE_GAP_MS;
    const waveIdx = Math.floor(waveTime / stride);
    const inWaveMs = waveTime % stride;

    if (waveIdx < waves.length && inWaveMs < waveDwellMs) {
      return {
        isFrozen: false,
        remainingMs: rem,
        visibleOptionIds: new Set(waves[waveIdx].optionIds),
      };
    }

    return {
      isFrozen: false,
      remainingMs: rem,
      visibleOptionIds: new Set<string>(),
    };
  }, [
    elapsedActiveMs,
    introFreezeMs,
    phase,
    round.options,
    totalMs,
    waveDwellMs,
    waves,
  ]);

  const clearFxTimers = useCallback(() => {
    for (const id of fxTimersRef.current) {
      window.clearTimeout(id);
    }
    fxTimersRef.current = [];
  }, []);

  useEffect(() => () => clearFxTimers(), [clearFxTimers]);

  const finalizeRound = useCallback(
    (finalWhackedIds: string[], endedBy: 'cleared' | 'timeout'): RoundResult | null => {
      if (phaseLockRef.current !== 'active') return null;
      phaseLockRef.current = 'reveal';

      const evaluation = evaluateRoundOutcome(
        finalWhackedIds,
        round.options,
        POINTS_PER_Q,
      );
      const activeElapsed = Math.max(
        0,
        Math.round(performance.now() - roundStartRef.current - introFreezeMs),
      );
      const elapsedMs = Math.min(totalMs, activeElapsed);

      const roundResult: RoundResult = {
        round,
        whackedIds: finalWhackedIds,
        targetsHit: evaluation.targetsHit,
        wrongHits: evaluation.wrongHits,
        missedTargets: evaluation.missedTargets,
        pointsEarned: evaluation.pointsEarned,
        elapsedMs,
        endedBy,
      };

      if (endedBy === 'cleared') {
        soundFx.playClear();
      } else {
        soundFx.playTimeout();
      }

      setResults((prev) => [...prev, roundResult]);
      setPhase('reveal');
      setAnnouncement(
        `${endedBy === 'cleared' ? 'Cleared!' : 'Time up!'} Earned ${evaluation.pointsEarned} points.`,
      );
      return roundResult;
    },
    [introFreezeMs, round, totalMs],
  );

  const startRound = useCallback(() => {
    clearFxTimers();
    setWhackBursts({});
    setPopups({});
    roundStartRef.current = performance.now();
    setElapsedActiveMs(0);
    setWhackedIds([]);
    setPhase('active');
    soundFx.playLaunch();
    setAnnouncement(
      `Question ${roundIdx + 1}: ${
        round.polarity === 'hit'
          ? 'HIT, whack the right answers.'
          : 'AVOID, whack the wrong answers.'
      } ${round.prompt}`,
    );
  }, [clearFxTimers, round, roundIdx]);

  const advanceNext = useCallback(() => {
    clearFxTimers();
    setWhackBursts({});
    setPopups({});
    const nextIdx = roundIdx + 1;
    if (nextIdx >= rounds.length) {
      if (!matchEndedRef.current) {
        matchEndedRef.current = true;
        onCompleteMatch(resultsRef.current);
      }
      return;
    }
    const nextRound = rounds[nextIdx];
    setRoundIdx(nextIdx);
    setWhackedIds([]);
    setElapsedActiveMs(0);
    if (manualLaunch) {
      setPhase('ready');
    } else {
      roundStartRef.current = performance.now();
      setPhase('active');
      soundFx.playLaunch();
      setAnnouncement(
        `Question ${nextIdx + 1}: ${
          nextRound.polarity === 'hit'
            ? 'HIT, whack the right answers.'
            : 'AVOID, whack the wrong answers.'
        } ${nextRound.prompt}`,
      );
    }
  }, [clearFxTimers, manualLaunch, onCompleteMatch, roundIdx, rounds]);

  useEffect(() => {
    if (!manualLaunch && roundIdx === 0 && phase === 'active') {
      roundStartRef.current = performance.now();
      setAnnouncement(
        `Question 1: ${
          round.polarity === 'hit'
            ? 'HIT, whack the right answers.'
            : 'AVOID, whack the wrong answers.'
        } ${round.prompt}`,
      );
    }
    // Only on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Continuous overall match timer when Manual Launch is enabled
  useEffect(() => {
    if (!manualLaunch) return;
    let rafId = 0;

    const tickMatch = () => {
      const elapsed = performance.now() - matchStartRef.current;
      const left = Math.max(0, totalMatchMs - elapsed);
      setMatchRemainingMs(left);

      if (left <= 0 && !matchEndedRef.current) {
        matchEndedRef.current = true;
        const currentResults = [...resultsRef.current];
        if (phaseLockRef.current === 'active') {
          const finalRes = finalizeRound(whackedIdsRef.current, 'timeout');
          if (finalRes) {
            currentResults.push(finalRes);
          }
        }
        onCompleteMatch(currentResults);
        return;
      }

      rafId = requestAnimationFrame(tickMatch);
    };

    rafId = requestAnimationFrame(tickMatch);
    return () => cancelAnimationFrame(rafId);
  }, [finalizeRound, manualLaunch, onCompleteMatch, totalMatchMs]);

  // Per-question freeze + active countdown loop
  useEffect(() => {
    if (phase !== 'active') return;
    let rafId = 0;

    const tick = () => {
      const elapsed = performance.now() - roundStartRef.current;
      setElapsedActiveMs(elapsed);
      if (elapsed >= introFreezeMs + totalMs) {
        finalizeRound(whackedIdsRef.current, 'timeout');
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [finalizeRound, introFreezeMs, phase, totalMs]);

  // Auto-advance after reveal when manualLaunch is off
  useEffect(() => {
    if (phase !== 'reveal' || manualLaunch) return;
    const timer = window.setTimeout(() => {
      advanceNext();
    }, REVEAL_AUTO_MS);
    return () => window.clearTimeout(timer);
  }, [advanceNext, manualLaunch, phase]);

  const perTargetPts = calculateTargetHitPoints(round.targetCount, POINTS_PER_Q);
  const wrongPenalty = calculateWrongHitPenalty(POINTS_PER_Q);

  const handleWhack = useCallback(
    (optionId: string) => {
      if (phaseLockRef.current !== 'active') return;
      if (whackedIds.includes(optionId)) return;
      if (!visibleOptionIds.has(optionId)) return;

      const option = round.options.find((o) => o.id === optionId);
      if (!option) return;

      const nextWhacked = [...whackedIds, optionId];
      setWhackedIds(nextWhacked);

      const burstType: 'target' | 'wrong' = option.isTarget
        ? 'target'
        : 'wrong';
      setWhackBursts((prev) => ({ ...prev, [optionId]: burstType }));
      setPopups((prev) => ({
        ...prev,
        [optionId]: {
          id: `${optionId}-${Date.now()}`,
          text: option.isTarget ? `+${perTargetPts}` : `${wrongPenalty}`,
          tone: option.isTarget ? 'positive' : 'negative',
        },
      }));

      const burstTimer = window.setTimeout(() => {
        setWhackBursts((prev) => {
          const copy = { ...prev };
          delete copy[optionId];
          return copy;
        });
      }, 320);

      const popupTimer = window.setTimeout(() => {
        setPopups((prev) => {
          const copy = { ...prev };
          delete copy[optionId];
          return copy;
        });
      }, 750);

      fxTimersRef.current.push(burstTimer, popupTimer);

      if (option.isTarget) {
        soundFx.playHit();
      } else {
        soundFx.playWrong();
      }

      const evaluation = evaluateRoundOutcome(
        nextWhacked,
        round.options,
        POINTS_PER_Q,
      );
      if (evaluation.allTargetsCleared) {
        finalizeRound(nextWhacked, 'cleared');
      }
    },
    [
      finalizeRound,
      perTargetPts,
      round.options,
      visibleOptionIds,
      whackedIds,
      wrongPenalty,
    ],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'active') {
        const num = Number(e.key);
        if (num >= 1 && num <= TOTAL_HOLES) {
          const opt = holeAssignments[num - 1];
          if (opt) {
            e.preventDefault();
            handleWhack(opt.id);
          }
        }
        return;
      }

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'BUTTON') return;

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (phase === 'ready') {
          startRound();
        } else if (phase === 'reveal') {
          advanceNext();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceNext, handleWhack, holeAssignments, phase, startRound]);

  const progressRatio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsDisplay = isFrozen
    ? `❄️ ${(remainingMs / 1000).toFixed(1)}s`
    : `${(remainingMs / 1000).toFixed(1)}s`;
  const matchSecondsDisplay = `${(matchRemainingMs / 1000).toFixed(1)}s`;
  const lastResult = phase === 'reveal' ? results[results.length - 1] : null;

  return (
    <section className="game-stage" aria-label="Active game board">
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className={`game-hud-bar ${manualLaunch ? 'has-match-timer' : ''}`}>
        <div className="hud-card">
          <span className="hud-label">Question</span>
          <span className="hud-value">
            {roundIdx + 1} / {rounds.length}
          </span>
        </div>

        <div className="hud-card">
          <span className="hud-label">Score</span>
          <span
            className={`hud-value ${displayScore < 0 ? 'negative' : ''}`}
            data-testid="hud-score"
          >
            {displayScore}
          </span>
        </div>

        <div className="hud-card">
          <span className="hud-label">
            {isFrozen ? 'Frozen (Read!)' : 'Question Timer'}
          </span>
          <span
            className={`hud-value ${isFrozen ? 'frozen' : remainingMs <= 3000 && phase === 'active' ? 'urgent' : ''}`}
            data-testid="hud-timer"
          >
            {secondsDisplay}
          </span>
        </div>

        {manualLaunch && (
          <div className="hud-card">
            <span className="hud-label">Match Timer</span>
            <span
              className={`hud-value ${matchRemainingMs <= 10000 ? 'urgent' : ''}`}
              data-testid="hud-match-timer"
            >
              {matchSecondsDisplay}
            </span>
          </div>
        )}

        <button
          type="button"
          className="secondary-btn quit-btn"
          onClick={onExitMatch}
        >
          Quit
        </button>
      </div>

      <div className="timer-track" aria-hidden="true">
        <div
          className={`timer-fill ${isFrozen ? 'frozen' : remainingMs <= 3000 ? 'low' : ''}`}
          style={{ transform: `scaleX(${progressRatio})` }}
        />
      </div>

      {phase === 'ready' ? (
        <div className="ready-lawn">
          <div className="ready-sign">
            <p className="section-heading">
              Question {roundIdx + 1} of {rounds.length}
            </p>
            <h2 className="prompt-question">
              Ready to pop {round.moleCount} moles?
            </h2>
            <button
              type="button"
              className="primary-btn"
              onClick={startRound}
            >
              Launch Question (Space)
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            key={`banner-${round.roundIndex}`}
            data-polarity={round.polarity}
            className={`prompt-banner flash-intro ${
              round.polarity === 'hit' ? 'polarity-hit' : 'polarity-avoid'
            }`}
          >
            <div className="polarity-row">
              <div className="meta-tags">
                <span className="meta-tag">{round.category.toUpperCase()}</span>
                <span className="meta-tag">{round.moleCount} Moles · 2× Pops</span>
              </div>
            </div>
            <h2 className="prompt-question">{round.prompt}</h2>
          </div>

          <div className="arcade-lawn-wrap">
            <div
              className="arcade-lawn cols-5"
              role="group"
              aria-label="Mole burrows"
            >
              {holeAssignments.map((option, slotIdx) => {
                if (!option) {
                  return (
                    <BurrowSlot
                      key={`empty-${round.roundIndex}-${slotIdx}`}
                      slotNumber={slotIdx + 1}
                      empty
                    />
                  );
                }

                const wasWhacked = whackedIds.includes(option.id);
                const isUp = visibleOptionIds.has(option.id);

                let visualState: MoleVisualState = 'active';
                let statusText: string | undefined;

                if (wasWhacked && option.isTarget) {
                  visualState = 'hit-target';
                  statusText = `+${perTargetPts}`;
                } else if (wasWhacked && !option.isTarget) {
                  visualState = 'hit-wrong';
                  statusText = `${wrongPenalty}`;
                } else if (phase === 'reveal' && option.isTarget) {
                  visualState = 'reveal-missed';
                  statusText = 'MISSED TARGET';
                } else if (phase === 'reveal' && !option.isTarget) {
                  visualState = 'reveal-safe';
                  statusText = option.isTrueMember ? 'TRUE (AVOID)' : 'DECOY';
                } else if (!isUp) {
                  visualState = 'hidden';
                }

                const isDisabled = phase !== 'active' || wasWhacked || !isUp;

                return (
                  <BurrowSlot
                    key={option.id}
                    slotNumber={slotIdx + 1}
                    optionId={option.id}
                    label={option.text}
                    state={visualState}
                    statusText={statusText}
                    disabled={isDisabled}
                    popDelayMs={isFrozen ? slotIdx * 40 : 0}
                    whackBurst={whackBursts[option.id] ?? null}
                    popup={popups[option.id] ?? null}
                    onWhack={handleWhack}
                  />
                );
              })}
            </div>

            {phase === 'reveal' && lastResult && (
              <div className="reveal-panel">
                <div className="reveal-text">
                  <p className="reveal-score-line">
                    {lastResult.endedBy === 'cleared'
                      ? 'All targets cleared!'
                      : "Time's up!"}{' '}
                    <span
                      className={
                        lastResult.pointsEarned >= 0 ? 'positive' : 'negative'
                      }
                    >
                      {lastResult.pointsEarned >= 0
                        ? `+${lastResult.pointsEarned}`
                        : lastResult.pointsEarned}{' '}
                      pts
                    </span>{' '}
                    ({lastResult.targetsHit}/{round.targetCount} targets
                    {lastResult.wrongHits > 0
                      ? `, ${lastResult.wrongHits} wrong`
                      : ''}
                    )
                  </p>
                  <p className="reveal-explanation">{round.explanation}</p>
                </div>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={advanceNext}
                >
                  {roundIdx + 1 >= rounds.length
                    ? 'View Final Score'
                    : 'Next Question →'}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
