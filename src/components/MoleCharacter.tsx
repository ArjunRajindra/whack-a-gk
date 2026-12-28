export type MoleVisualState =
  | 'active'
  | 'hidden'
  | 'hit-target'
  | 'hit-wrong'
  | 'reveal-missed'
  | 'reveal-safe';

interface MoleSvgProps {
  state: MoleVisualState;
}

export function MoleSvg({ state }: MoleSvgProps) {
  const isHitTarget = state === 'hit-target';
  const isHitWrong = state === 'hit-wrong';
  const isMissed = state === 'reveal-missed';
  const isSafe = state === 'reveal-safe';

  return (
    <svg
      className="mole-svg"
      viewBox="0 0 100 72"
      aria-hidden="true"
      focusable="false"
    >
      {/* Ears */}
      <circle cx="30" cy="20" r="7.5" fill="#6b4423" stroke="#3b220d" strokeWidth="2.4" />
      <circle cx="30" cy="20" r="3.8" fill="#d99b82" />
      <circle cx="70" cy="20" r="7.5" fill="#6b4423" stroke="#3b220d" strokeWidth="2.4" />
      <circle cx="70" cy="20" r="3.8" fill="#d99b82" />

      {/* Slimmer Head & Emerging Torso */}
      <path
        d="M27 72 C27 30, 32 9, 50 9 C68 9, 73 30, 73 72 Z"
        fill={isHitWrong ? '#7f4438' : '#85552d'}
        stroke="#3b220d"
        strokeWidth="2.8"
      />

      {/* Belly/face patch */}
      <ellipse cx="50" cy="52" rx="15" ry="17" fill="#c79a6b" />

      {/* Rosy cheeks */}
      <ellipse cx="35" cy="39" rx="4.2" ry="2.6" fill="#f472b6" opacity="0.55" />
      <ellipse cx="65" cy="39" rx="4.2" ry="2.6" fill="#f472b6" opacity="0.55" />

      {/* Eyes by state */}
      {isHitTarget && (
        <g stroke="#1e1b18" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M37 27 L43 33 M43 27 L37 33" />
          <path d="M57 27 L63 33 M63 27 L57 33" />
          <polygon points="18,11 20,16 25,16 21,19 23,24 18,21 13,24 15,19 11,16 16,16" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
          <polygon points="82,9 84,13 88,13 85,16 86,20 82,18 78,20 79,16 76,13 80,13" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
        </g>
      )}

      {isHitWrong && (
        <g stroke="#29120e" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M36 27 L43 34 M43 27 L36 34" />
          <path d="M57 27 L64 34 M64 27 L57 34" />
        </g>
      )}

      {(state === 'active' || state === 'hidden' || isMissed) && (
        <g>
          <circle cx="40" cy="30" r="4.4" fill="#1c1917" />
          <circle cx="38.8" cy="28.6" r="1.6" fill="#ffffff" />
          <circle cx="60" cy="30" r="4.4" fill="#1c1917" />
          <circle cx="58.8" cy="28.6" r="1.6" fill="#ffffff" />
          {isMissed && (
            <circle
              cx="50"
              cy="35"
              r="26"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
          )}
        </g>
      )}

      {isSafe && (
        <g stroke="#1c1917" strokeWidth="2.3" strokeLinecap="round" fill="none">
          <path d="M36 31 Q40 34 44 31" />
          <path d="M56 31 Q60 34 64 31" />
        </g>
      )}

      {/* Snout */}
      <ellipse cx="50" cy="40" rx="6" ry="4.2" fill="#f472b6" stroke="#831843" strokeWidth="1.4" />
      <ellipse cx="48.5" cy="38.8" rx="1.8" ry="0.9" fill="#fbcfe8" />

      {/* Whiskers */}
      <g stroke="#3b220d" strokeWidth="1.5" strokeLinecap="round">
        <line x1="27" y1="39" x2="36" y2="41" />
        <line x1="26" y1="44" x2="36" y2="43.5" />
        <line x1="73" y1="39" x2="64" y2="41" />
        <line x1="74" y1="44" x2="64" y2="43.5" />
      </g>

      {/* Mouth */}
      {isHitTarget ? (
        <ellipse cx="50" cy="49" rx="4" ry="3.2" fill="#3b220d" />
      ) : isHitWrong ? (
        <path d="M43 51 Q46.5 47 50 51 Q53.5 55 57 51" fill="none" stroke="#3b220d" strokeWidth="2.1" strokeLinecap="round" />
      ) : (
        <path d="M44 47 Q50 53 56 47" fill="none" stroke="#3b220d" strokeWidth="2.1" strokeLinecap="round" />
      )}

      {/* Paws peeking over dirt rim */}
      <ellipse cx="32" cy="67" rx="7" ry="4.2" fill="#6b4423" stroke="#3b220d" strokeWidth="2" />
      <ellipse cx="68" cy="67" rx="7" ry="4.2" fill="#6b4423" stroke="#3b220d" strokeWidth="2" />
    </svg>
  );
}
