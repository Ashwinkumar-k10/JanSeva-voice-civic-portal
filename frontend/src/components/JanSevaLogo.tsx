interface JanSevaLogoProps {
  className?: string;
}

/**
 * Custom civic brand emblem combining a trust shield, spoken voice waves,
 * and a verified resolution check mark.
 */
export function JanSevaLogo({ className = "h-10 w-10" }: JanSevaLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="JanSeva Civic Voice Emblem"
    >
      <defs>
        <linearGradient id="js_shield_grad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0041CA" />
          <stop offset="100%" stopColor="#002A8F" />
        </linearGradient>
      </defs>

      {/* Rounded civic seal badge */}
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#js_shield_grad)" />
      <rect
        x="4.5"
        y="4.5"
        width="39"
        height="39"
        rx="10.5"
        stroke="white"
        strokeOpacity="0.18"
        strokeWidth="1.2"
      />

      {/* Voice waveform bars on left */}
      <rect x="11" y="20" width="3" height="8" rx="1.5" fill="#93C5FD" />
      <rect x="16" y="15" width="3" height="18" rx="1.5" fill="#FFFFFF" />
      <rect x="21" y="18" width="3" height="12" rx="1.5" fill="#93C5FD" />

      {/* Emerald verified check badge on right */}
      <circle cx="32.5" cy="24" r="8.5" fill="#047857" stroke="#FFFFFF" strokeWidth="1.8" />
      <path
        d="M28.8 24.1L31.4 26.7L36.5 21.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
