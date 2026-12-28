export function LogoMole() {
  return (
    <svg
      className="logo-mole-svg"
      viewBox="0 0 64 64"
      role="img"
      aria-label="Whack-a-GK half-green half-red mole logo"
    >
      <defs>
        <clipPath id="logo-left-half">
          <rect x="0" y="0" width="32" height="64" />
        </clipPath>
        <clipPath id="logo-right-half">
          <rect x="32" y="0" width="32" height="64" />
        </clipPath>
      </defs>

      {/* Left (Green) & Right (Red) Mole Ears */}
      <circle cx="17" cy="24" r="5" fill="#10b981" stroke="#064e3b" strokeWidth="1.8" />
      <circle cx="45" cy="24" r="5" fill="#f43f5e" stroke="#881337" strokeWidth="1.8" />

      {/* Half-Green Left Head */}
      <path
        d="M14 58 C14 31, 18 16, 32 16 C46 16, 50 31, 50 58 Z"
        fill="#10b981"
        clipPath="url(#logo-left-half)"
      />
      {/* Half-Red Right Head */}
      <path
        d="M14 58 C14 31, 18 16, 32 16 C46 16, 50 31, 50 58 Z"
        fill="#f43f5e"
        clipPath="url(#logo-right-half)"
      />
      {/* Head Outline */}
      <path
        d="M14 58 C14 31, 18 16, 32 16 C46 16, 50 31, 50 58 Z"
        fill="none"
        stroke="#1e293b"
        strokeWidth="2.2"
      />

      {/* Tilted Hat on Left Side */}
      <g transform="translate(11, 8) rotate(-22 12 10)">
        <ellipse cx="12" cy="13" rx="11" ry="3.2" fill="#facc15" stroke="#78350f" strokeWidth="1.6" />
        <path d="M5 12 L7 3 L17 3 L19 12 Z" fill="#eab308" stroke="#78350f" strokeWidth="1.6" />
        <rect x="6.5" y="9" width="11" height="2.4" fill="#1e293b" />
      </g>

      {/* Glasses */}
      <g stroke="#0f172a" strokeWidth="2" fill="rgba(255,255,255,0.28)">
        <circle cx="24" cy="33" r="5.5" />
        <circle cx="40" cy="33" r="5.5" />
        <line x1="29.5" y1="33" x2="34.5" y2="33" />
      </g>

      {/* Pained Wince Eyes (> <) */}
      <g stroke="#0f172a" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M22 30.5 L26 33 L22 35.5" />
        <path d="M42 30.5 L38 33 L42 35.5" />
      </g>

      {/* Snout & Pained Grimace Mouth */}
      <ellipse cx="32" cy="40" rx="4.5" ry="3" fill="#fbcfe8" stroke="#831843" strokeWidth="1.2" />
      <path
        d="M25 47 Q28.5 44 32 47 Q35.5 50 39 47"
        fill="none"
        stroke="#0f172a"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Hammer Hitting Right Side of Head */}
      <g transform="translate(36, 2) rotate(24 14 14)">
        <rect x="13" y="13" width="4.5" height="20" rx="2" fill="#d97706" stroke="#451a03" strokeWidth="1.5" />
        <rect x="5" y="4" width="18" height="10" rx="3" fill="#64748b" stroke="#0f172a" strokeWidth="1.6" />
      </g>

      {/* Pain Impact Star */}
      <polygon
        points="47,13 49,17 53,17 50,19.5 51,23.5 47,21 43,23.5 44,19.5 41,17 45,17"
        fill="#facc15"
        stroke="#b45309"
        strokeWidth="1"
      />
    </svg>
  );
}
