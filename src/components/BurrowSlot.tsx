import { CSSProperties } from 'react';
import { MoleSvg, MoleVisualState } from './MoleCharacter';

export interface FloatingPopup {
  id: string;
  text: string;
  tone: 'positive' | 'negative';
}

interface BurrowSlotProps {
  slotNumber: number;
  optionId?: string;
  label?: string;
  state?: MoleVisualState;
  statusText?: string;
  disabled?: boolean;
  popDelayMs?: number;
  whackBurst?: 'target' | 'wrong' | null;
  popup?: FloatingPopup | null;
  empty?: boolean;
  onWhack?: (optionId: string) => void;
}

export function BurrowSlot({
  slotNumber,
  optionId,
  label,
  state = 'active',
  statusText,
  disabled = false,
  popDelayMs = 0,
  whackBurst,
  popup,
  empty = false,
  onWhack,
}: BurrowSlotProps) {
  const animStyle = {
    '--pop-delay': state === 'active' ? `${popDelayMs}ms` : '0ms',
  } as CSSProperties;

  return (
    <div className={`burrow-slot ${empty ? 'is-empty' : ''}`}>
      <div className="burrow-pit-back" aria-hidden="true" />

      {!empty && optionId && label && onWhack ? (
        <button
          type="button"
          disabled={disabled}
          className={`mole-btn ${state === 'hidden' ? 'is-hidden' : 'popped'} state-${state}`}
          style={animStyle}
          onClick={() => onWhack(optionId)}
          aria-label={`Hole ${slotNumber}: ${label}${
            statusText ? `, ${statusText}` : ''
          }`}
        >
          <div className="burrow-top-mask">
            <MoleSvg state={state} />
          </div>

          <div className="burrow-dirt-front" aria-hidden="true">
            <span className="hole-number-badge">{slotNumber}</span>
          </div>

          <div className="placard-mask">
            <div className={`mole-placard state-${state}`}>
              <span className="mole-key" aria-hidden="true">
                {slotNumber}
              </span>
              <span className="mole-label">{label}</span>
              {statusText && (
                <span className="mole-status-tag">{statusText}</span>
              )}
            </div>
          </div>
        </button>
      ) : (
        <div className="mole-btn is-empty-hole" aria-hidden="true">
          <div className="burrow-top-mask" />
          <div className="burrow-dirt-front">
            <span className="hole-number-badge">{slotNumber}</span>
          </div>
          <div className="placard-mask" />
        </div>
      )}

      <div className="burrow-fx-layer" aria-hidden="true">
        {whackBurst && (
          <svg
            className={`mallet-fx burst-${whackBurst}`}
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
                fill={whackBurst === 'target' ? '#ef4444' : '#64748b'}
                stroke="#451a03"
                strokeWidth="2.5"
                transform="rotate(-18 23 14)"
              />
              <rect
                x="11"
                y="8"
                width="10"
                height="6"
                rx="3"
                fill="rgba(255,255,255,0.35)"
                transform="rotate(-18 23 14)"
              />
            </g>
          </svg>
        )}

        {popup && (
          <span key={popup.id} className={`score-popup ${popup.tone}`}>
            {popup.text}
          </span>
        )}
      </div>
    </div>
  );
}
