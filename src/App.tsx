import { useMemo, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { LogoMole } from './components/LogoMole';
import { SetupScreen } from './components/SetupScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { HANDCRAFTED_LIST_QUESTIONS } from './data/handcraftedLists';
import { buildMatchRounds } from './engine/questionGenerator';
import { randomSeed } from './engine/rng';
import { MODE_POINTS_PER_QUESTION } from './engine/scoring';
import {
  clearSeenIds,
  getHighScore,
  loadPreferences,
  loadSeenIds,
  recordHighScore,
  savePreferences,
  saveSeenIds,
} from './engine/storage';
import {
  GeneratedRound,
  MatchConfig,
  MatchSummary,
  PlayerPreferences,
  RoundResult,
} from './engine/types';
import { soundFx } from './utils/sound';

const QUESTIONS_PER_MATCH = 10;

type ScreenState =
  | { view: 'setup' }
  | { view: 'playing'; config: MatchConfig; rounds: GeneratedRound[] }
  | { view: 'summary'; summary: MatchSummary };

function computeSummary(
  config: MatchConfig,
  results: RoundResult[],
  isNewHighScore: boolean,
): MatchSummary {
  const totalScore = results.reduce((sum, r) => sum + r.pointsEarned, 0);
  const maxPossibleScore =
    results.length * MODE_POINTS_PER_QUESTION[config.mode];

  const totalTargets = results.reduce((sum, r) => sum + r.round.targetCount, 0);
  const totalHits = results.reduce((sum, r) => sum + r.targetsHit, 0);
  const totalWrong = results.reduce((sum, r) => sum + r.wrongHits, 0);
  const denominator = Math.max(1, totalTargets + totalWrong);
  const accuracyPercent = Math.round((totalHits / denominator) * 100);

  const averageReactionMs =
    results.length > 0
      ? Math.round(
          results.reduce((sum, r) => sum + r.elapsedMs, 0) / results.length,
        )
      : 0;

  let currentStreak = 0;
  let bestStreak = 0;
  for (const r of results) {
    if (r.missedTargets === 0 && r.wrongHits === 0) {
      currentStreak += 1;
      bestStreak = Math.max(bestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  return {
    config,
    results,
    totalScore,
    maxPossibleScore,
    accuracyPercent,
    averageReactionMs,
    bestStreak,
    isNewHighScore,
  };
}

export function App() {
  const [prefs, setPrefs] = useState<PlayerPreferences>(() => {
    const loaded = loadPreferences();
    soundFx.setMuted(loaded.muted);
    return loaded;
  });
  const [seenIds, setSeenIds] = useState<string[]>(() => loadSeenIds());
  const [screen, setScreen] = useState<ScreenState>({ view: 'setup' });

  const regionFilteredPool = useMemo(
    () =>
      HANDCRAFTED_LIST_QUESTIONS.filter((q) =>
        prefs.regionFilter === 'all' ? true : q.region === prefs.regionFilter,
      ),
    [prefs.regionFilter],
  );

  const seenInPoolCount = useMemo(() => {
    const poolIds = new Set(regionFilteredPool.map((q) => q.id));
    return seenIds.filter((id) => poolIds.has(id)).length;
  }, [regionFilteredPool, seenIds]);

  const highScore = getHighScore(
    'question',
    prefs.difficulty,
    prefs.escalateOverTime,
  );

  const handleUpdatePrefs = (next: PlayerPreferences) => {
    setPrefs(next);
    savePreferences(next);
    soundFx.setMuted(next.muted);
  };

  const handleResetSeen = () => {
    clearSeenIds();
    setSeenIds([]);
  };

  const startNewMatch = (currentSeen = seenIds) => {
    const config: MatchConfig = {
      mode: 'question',
      playerMode: 'solo',
      difficulty: prefs.difficulty,
      escalateOverTime: prefs.escalateOverTime,
      regionFilter: prefs.regionFilter,
      totalQuestions: Math.min(QUESTIONS_PER_MATCH, regionFilteredPool.length),
      manualLaunch: prefs.manualLaunch,
      seed: randomSeed(),
    };

    const { rounds, newlySelectedIds, exhaustedBag } = buildMatchRounds(
      HANDCRAFTED_LIST_QUESTIONS,
      config,
      currentSeen,
    );

    const currentPoolIds = new Set(regionFilteredPool.map((q) => q.id));
    const otherRegionSeen = currentSeen.filter((id) => !currentPoolIds.has(id));
    const nextSeen = exhaustedBag
      ? Array.from(new Set([...otherRegionSeen, ...newlySelectedIds]))
      : Array.from(new Set([...currentSeen, ...newlySelectedIds]));

    setSeenIds(nextSeen);
    saveSeenIds(nextSeen);
    setScreen({ view: 'playing', config, rounds });
  };

  const handleCompleteMatch = (results: RoundResult[]) => {
    if (screen.view !== 'playing') return;
    const totalScore = results.reduce((sum, r) => sum + r.pointsEarned, 0);
    const isNew = recordHighScore(
      screen.config.mode,
      screen.config.difficulty,
      screen.config.escalateOverTime,
      totalScore,
    );
    setScreen({
      view: 'summary',
      summary: computeSummary(screen.config, results, isNew),
    });
  };

  const isPlaying = screen.view === 'playing';

  return (
    <div className={`app-shell ${isPlaying ? 'is-playing' : ''}`}>
      <div className="sky-backdrop" aria-hidden="true">
        <svg className="cloud cloud-1" viewBox="0 0 200 80">
          <path
            d="M35 65 H165 C180 65 190 55 190 42 C190 30 180 21 168 21 C164 9 152 2 138 2 C123 2 111 11 107 24 C101 18 92 14 82 14 C65 14 51 27 49 43 C35 44 25 53 25 60 C25 63 29 65 35 65 Z"
            fill="rgba(255,255,255,0.88)"
          />
        </svg>
        <svg className="cloud cloud-2" viewBox="0 0 200 80">
          <path
            d="M35 65 H165 C180 65 190 55 190 42 C190 30 180 21 168 21 C164 9 152 2 138 2 C123 2 111 11 107 24 C101 18 92 14 82 14 C65 14 51 27 49 43 C35 44 25 53 25 60 C25 63 29 65 35 65 Z"
            fill="rgba(255,255,255,0.78)"
          />
        </svg>
        <svg className="cloud cloud-3" viewBox="0 0 200 80">
          <path
            d="M35 65 H165 C180 65 190 55 190 42 C190 30 180 21 168 21 C164 9 152 2 138 2 C123 2 111 11 107 24 C101 18 92 14 82 14 C65 14 51 27 49 43 C35 44 25 53 25 60 C25 63 29 65 35 65 Z"
            fill="rgba(255,255,255,0.82)"
          />
        </svg>
      </div>
      <header className={`app-header ${isPlaying ? 'compact' : ''}`}>
        <div className="brand-wrap">
          <div className="brand-icon">
            <LogoMole />
          </div>
          <div>
            <h1 className="brand-title">Whack-a-GK</h1>
            {!isPlaying && (
              <p className="brand-subtitle">
                Arcade General Knowledge · Mode 1 Prototype
              </p>
            )}
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-pressed={prefs.muted}
            onClick={() =>
              handleUpdatePrefs({ ...prefs, muted: !prefs.muted })
            }
          >
            {prefs.muted ? '🔇 Muted' : '🔊 SFX'}
          </button>
        </div>
      </header>

      <main className={isPlaying ? 'stage-main' : ''}>
        {screen.view === 'setup' && (
          <SetupScreen
            prefs={prefs}
            highScore={highScore}
            seenCount={seenInPoolCount}
            totalPoolCount={regionFilteredPool.length}
            onUpdatePrefs={handleUpdatePrefs}
            onResetSeen={handleResetSeen}
            onStartGame={() => startNewMatch(seenIds)}
          />
        )}

        {screen.view === 'playing' && (
          <GameBoard
            rounds={screen.rounds}
            manualLaunch={screen.config.manualLaunch}
            onCompleteMatch={handleCompleteMatch}
            onExitMatch={() => setScreen({ view: 'setup' })}
          />
        )}

        {screen.view === 'summary' && (
          <SummaryScreen
            summary={screen.summary}
            onPlayAgain={() => startNewMatch(seenIds)}
            onBackToSetup={() => setScreen({ view: 'setup' })}
          />
        )}
      </main>
    </div>
  );
}
