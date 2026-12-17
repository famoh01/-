import React, { useId } from "react";

interface BrandLogoProps {
  className?: string;
  showSub?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = "", showSub = false }) => {
  const gradId = `fam-gold-${useId().replace(/:/g, "")}`;

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D8B25C]/35 bg-gradient-to-b from-[#1D1B16] to-[#0E1015] shadow-[inset_0_1px_0_rgba(243,223,166,0.28),0_8px_20px_-8px_rgba(216,178,92,0.4)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5E4B1" />
              <stop offset="55%" stopColor="#D8B25C" />
              <stop offset="100%" stopColor="#A9822D" />
            </linearGradient>
          </defs>
          {/* Outer precision probability arc */}
          <path
            d="M4.5 16.5A8.5 8.5 0 0 1 19.5 16.5"
            stroke={`url(#${gradId})`}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
          <path
            d="M4.5 16.5A8.5 8.5 0 0 1 16.2 8.9"
            stroke={`url(#${gradId})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Geometric bullion T crossbar & needle */}
          <path
            d="M8.5 11.5H15.5"
            stroke={`url(#${gradId})`}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M12 11.5V19"
            stroke={`url(#${gradId})`}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="16.4" cy="8.8" r="1.65" fill="#F5E4B1" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.18rem] font-bold tracking-[-0.02em] text-[#F5F3ED]">
          Fam
          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#D8B25C] align-baseline" />
        </span>
        {showSub && (
          <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#A89C82]">
            XAU/USD BOT
          </span>
        )}
      </span>
    </span>
  );
};
