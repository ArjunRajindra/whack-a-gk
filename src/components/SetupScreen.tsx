import { useState } from 'react';
import {
  DifficultyPreset,
  PlayerPreferences,
  RegionFilter,
} from '../engine/types';
import { soundFx } from '../utils/sound';
import { MoleSvg } from './MoleCharacter';

interface SetupScreenProps {
  prefs: PlayerPreferences;
  highScore: number;
  seenCount: number;
  totalPoolCount: number;
  onUpdatePrefs: (next: PlayerPreferences) => void;
  onResetSeen: () => void;
  onStartGame: () => void;
}

interface MoleChoiceOption {
  id: string;
  label: string;
  sub: string;
  badge?: string;
  disabled?: boolean;
}

const MODE_CHOICES: MoleChoiceOption[] = [
  {
    id: 'question',
    label: 'Mode 1: Question',
    sub: '10 rounds · 5 moles · hidden targets',
    badge: 'Playable',
  },
  {
    id: 'surprise',
    label: 'Mode 2: Surprise',
    sub: '30s wave · switching options',
    badge: 'Phase 2',
    disabled: true,
  },
  {
    id: 'local-2p',
    label: 'Local 2-Player',
    sub: 'Same-device shared seed',
    badge: 'Phase 3',
    disabled: true,
  },
];

const DIFFICULTIES: MoleChoiceOption[] = [
  { id: 'easy', label: 'Easy', sub: '10s timer · 20% Red' },
  { id: 'medium', label: 'Medium', sub: '8.5s timer · 40% Red' },
  { id: 'hard', label: 'Hard', sub: '7.5s timer · Closest decoys' },
];

const REGIONS: MoleChoiceOption[] = [
  { id: 'all', label: 'All Topics', sub: '30 GK lists' },
  { id: 'global', label: 'Global GK', sub: 'World trivia' },
  { id: 'india', label: 'India GK', sub: 'India & history' },
];

interface MoleChoiceGroupProps {
  label: string;
  options: MoleChoiceOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

function MoleChoiceGroup({
  label,
  options,
  selectedId,
  onSelect,
}: MoleChoiceGroupProps) {
  const [justWhackedId, setJustWhackedId] = useState<string | null>(null);

  const handlePick = (opt: MoleChoiceOption) => {
    if (opt.disabled || opt.id === selectedId) return;
    soundFx.playHit();
    setJustWhackedId(opt.id);
    window.setTimeout(() => {
      setJustWhackedId((curr) => (curr === opt.id ? null : curr));
    }, 320);
    onSelect(opt.id);
  };

  return (
    <div className="setup-lawn-strip" role="group" aria-label={label}>
      {options.map((opt, idx) => {
        const isSelected = opt.id === selectedId;
        const isBursting = justWhackedId === opt.id;

        return (
          <div className="setup-burrow-slot" key={opt.id}>
            <div className="burrow-pit-back" aria-hidden="true" />
            <button
              type="button"
              disabled={opt.disabled}
              aria-pressed={isSelected}
              className={`setup-mole-btn ${
                isSelected ? 'is-selected-down' : 'is-up'
              } ${opt.disabled ? 'is-disabled' : ''}`}
              onClick={() => handlePick(opt)}
            >
              <div className="burrow-top-mask">
                <MoleSvg state={isSelected ? 'hit-target' : 'active'} />
              </div>

              <div className="burrow-dirt-front" aria-hidden="true">
                <span className="hole-number-badge">{idx + 1}</span>
              </div>

              <div className="placard-mask">
                <div
                  className={`mole-placard setup-placard ${
                    isSelected ? 'is-selected' : ''
                  }`}
                >
                  <span className="placard-title-row">
                    <span className="mole-label">{opt.label}</span>
                    {opt.badge && (
                      <span
                        className={`badge ${
                          opt.disabled ? 'badge-soon' : 'badge-active'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </span>
                  <span className="placard-sub">{opt.sub}</span>
                </div>
              </div>
            </button>

            {isBursting && (
              <div className="burrow-fx-layer" aria-hidden="true">
                <svg
                  className="mallet-fx burst-target"
                  viewBox="0 0 80 80"
                  focusable="false"
                >
                  <g transform="translate(18, 12)">
                    <rect
                      x="22"
                      y="22"
                      width="8"
                      height="38"
                      rx="4"
                      fill="#d97706"
                      stroke="#451a03"
                      strokeWidth="2.5"
                      transform="rotate(28 26 26)"
                    />
                    <rect
                      x="6"
                      y="4"
                      width="34"
                      height="20"
                      rx="6"
                      fill="#ef4444"
                      stroke="#451a03"
                      strokeWidth="2.5"
                      transform="rotate(-18 23 14)"
                    />
                  </g>
                </svg>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SetupScreen({
  prefs,
  highScore,
  seenCount,
  totalPoolCount,
  onUpdatePrefs,
  onResetSeen,
  onStartGame,
}: SetupScreenProps) {
  return (
    <section className="panel setup-grid" aria-labelledby="setup-heading">
      <div>
        <h2 id="setup-heading" className="section-heading">
          1. Whack a Mole to Pick Mode
        </h2>
        <MoleChoiceGroup
          label="Game Mode"
          options={MODE_CHOICES}
          selectedId="question"
          onSelect={() => {}}
        />
      </div>

      <div>
        <h2 className="section-heading">2. Whack to Pick Difficulty</h2>
        <MoleChoiceGroup
          label="Difficulty preset"
          options={DIFFICULTIES}
          selectedId={prefs.difficulty}
          onSelect={(id) =>
            onUpdatePrefs({ ...prefs, difficulty: id as DifficultyPreset })
          }
        />
      </div>

      <div>
        <h2 className="section-heading">3. Whack to Pick Question Pool</h2>
        <MoleChoiceGroup
          label="Region filter"
          options={REGIONS}
          selectedId={prefs.regionFilter}
          onSelect={(id) =>
            onUpdatePrefs({ ...prefs, regionFilter: id as RegionFilter })
          }
        />
      </div>

      <div className="toggles-grid">
        <label className="toggle-box" htmlFor="toggle-escalate">
          <input
            id="toggle-escalate"
            type="checkbox"
            checked={prefs.escalateOverTime}
            onChange={(e) =>
              onUpdatePrefs({ ...prefs, escalateOverTime: e.target.checked })
            }
          />
          <span>
            <span className="toggle-title">Escalate Over 10 Questions</span>
            <span className="toggle-sub">
              Ramps red rounds, wave speed, and tighter timers.
            </span>
          </span>
        </label>

        <label className="toggle-box" htmlFor="toggle-manual">
          <input
            id="toggle-manual"
            type="checkbox"
            checked={prefs.manualLaunch}
            onChange={(e) =>
              onUpdatePrefs({ ...prefs, manualLaunch: e.target.checked })
            }
          />
          <span>
            <span className="toggle-title">Manual Launch Button</span>
            <span className="toggle-sub">
              Uses a continuous overall match timer while you launch each round.
            </span>
          </span>
        </label>
      </div>

      <div className="rules-strip">
        <div>
          <strong className="positive">Green Box:</strong> Whack the{' '}
          <strong>RIGHT</strong> answers.
        </div>
        <div>
          <strong className="negative">Red Box:</strong> Whack the{' '}
          <strong>WRONG</strong> answers.
        </div>
        <div>
          <strong>12-pt Scoring:</strong> +12/+6/+4/+3 per target ·{' '}
          <span className="negative">−12</span> per wrong mole.
        </div>
      </div>

      <div className="setup-footer">
        <div className="header-actions">
          <span className="stat-pill">Best ({prefs.difficulty}): {highScore} / 120</span>
          <span className="stat-pill">
            Seen: {seenCount} / {totalPoolCount}
          </span>
          {seenCount > 0 && (
            <button
              type="button"
              className="secondary-btn"
              onClick={onResetSeen}
            >
              Reset Seen Bag
            </button>
          )}
        </div>

        <button
          type="button"
          className="primary-btn"
          onClick={onStartGame}
        >
          Start 10-Question Game
        </button>
      </div>
    </section>
  );
}
