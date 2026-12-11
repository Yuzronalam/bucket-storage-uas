import React from 'react';

export const CrimsonVaultIllustration: React.FC = () => {
  return (
    <div
      className="relative mx-auto flex h-40 w-full max-w-[240px] items-center justify-center select-none"
      aria-hidden="true"
    >
      {/* Ambient crimson glow behind vault */}
      <div className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(226,34,39,0.22)_0%,rgba(108,1,2,0.12)_50%,transparent_75%)] blur-xl" />

      <div className="animate-vault-float relative h-32 w-44">
        {/* Bottom obsidian glass plate */}
        <svg
          viewBox="0 0 220 150"
          className="h-full w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.65)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="vaultPlateBase" x1="20" y1="80" x2="200" y2="140" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1A1D24" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0E0F13" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="vaultPlateMid" x1="30" y1="50" x2="190" y2="115" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#440101" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#1D1216" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="vaultPlateTop" x1="40" y1="18" x2="180" y2="85" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8C080D" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#440101" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#1E252B" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="vaultRim" x1="40" y1="18" x2="180" y2="85" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E22227" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#F8FAFC" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#55666E" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          {/* Layer 1: Base Plate */}
          <path
            d="M110 82L194 114L110 144L26 114L110 82Z"
            fill="url(#vaultPlateBase)"
            stroke="#55666E"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />

          {/* Layer 2: Middle Crimson Plate */}
          <path
            d="M110 54L190 84L110 114L30 84L110 54Z"
            fill="url(#vaultPlateMid)"
            stroke="#C7080C"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />

          {/* Layer 3: Top Translucent Crimson Glass Vault */}
          <path
            d="M110 20L188 50L110 80L32 50L110 20Z"
            fill="url(#vaultPlateTop)"
            stroke="url(#vaultRim)"
            strokeWidth="1.4"
          />

          {/* Central Vault Core */}
          <ellipse
            cx="110"
            cy="50"
            rx="24"
            ry="10"
            fill="#09090C"
            fillOpacity="0.55"
            stroke="#E22227"
            strokeOpacity="0.75"
            strokeWidth="1.2"
          />
          <ellipse
            cx="110"
            cy="50"
            rx="10"
            ry="4.2"
            fill="#E22227"
            fillOpacity="0.9"
          />

          {/* Subtle glass reflection lines */}
          <path
            d="M66 44L108 28L134 38"
            stroke="#F8FAFC"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};
