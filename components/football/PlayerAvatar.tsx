"use client";

import React, { useState } from "react";

export interface PlayerAvatarProps {
  playerId?: string | null;
  src?: string | null;
  name: string;
  initials?: string;
  flagEmoji?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "cell";
  shape?: "circle" | "rounded";
  className?: string;
  showFlagBadge?: boolean;
}

const sizeClasses: Record<NonNullable<PlayerAvatarProps["size"]>, string> = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
  cell: "w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 text-sm sm:text-base",
};

/**
 * Derives a consistent, high-contrast athletic gradient for a player based on their name hash.
 */
function getPlayerGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const palettes = [
    "from-emerald-700 to-teal-900 text-emerald-100",
    "from-blue-700 to-indigo-950 text-blue-100",
    "from-violet-700 to-purple-950 text-violet-100",
    "from-amber-600 to-amber-950 text-amber-100",
    "from-cyan-700 to-slate-900 text-cyan-100",
    "from-rose-700 to-slate-900 text-rose-100",
  ];
  return palettes[Math.abs(hash) % palettes.length];
}

/**
 * Universal Production Player Avatar Component
 * 
 * Resolution Priority:
 * 1. Verified Production Media (R2/S3/local WebP variant)
 * 2. Generated FootballMiniverse Athletic Monogram Fallback (Zero broken images)
 */
export function PlayerAvatar({
  playerId,
  src,
  name,
  initials,
  flagEmoji,
  size = "md",
  shape = "rounded",
  className = "",
  showFlagBadge = false,
}: PlayerAvatarProps) {
  const [attemptIndex, setAttemptIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  // Compute initials if not provided
  const computedInitials =
    initials ||
    name
      .split(/[\s\-]+/)
      .map((part) => part.charAt(0))
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() ||
    "FB";

  const sizeClass = sizeClasses[size];
  const roundedClass = shape === "circle" ? "rounded-full" : "rounded-xl";
  const gradientClass = getPlayerGradient(name);

  // Resolve candidate image paths
  const candidateUrls = React.useMemo(() => {
    const list: string[] = [];
    if (src) list.push(src);
    if (playerId) {
      const safeId = playerId.replace(/[^a-zA-Z0-9_\-]/g, "_");
      list.push(`/media/football/players/${safeId}/portrait-256.webp`);
      list.push(`/media/football/players/${safeId}/portrait.webp`);
      list.push(`/media/football/players/${safeId}/portrait-128.webp`);
    }
    return list;
  }, [src, playerId]);

  const currentSrc = attemptIndex < candidateUrls.length ? candidateUrls[attemptIndex] : null;

  return (
    <div
      className={`relative shrink-0 select-none ${sizeClass} ${className}`}
      aria-label={`Avatar for ${name}`}
    >
      <div
        className={`relative w-full h-full overflow-hidden border border-border/80 shadow-xs ${roundedClass} flex items-center justify-center`}
      >
        {currentSrc ? (
          <>
            {!isLoaded && (
              <div
                className={`absolute inset-0 bg-gradient-to-br ${gradientClass} flex items-center justify-center font-bold font-mono animate-pulse`}
              >
                <span>{computedInitials}</span>
              </div>
            )}
            <img
              key={currentSrc}
              src={currentSrc}
              alt={name}
              loading="lazy"
              onLoad={() => setIsLoaded(true)}
              onError={() => {
                setIsLoaded(false);
                setAttemptIndex((prev) => prev + 1);
              }}
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                isLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${gradientClass} flex flex-col items-center justify-center font-black tracking-tight`}
          >
            <svg
              className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
              viewBox="0 0 40 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="20" cy="20" r="16" />
              <path d="M4 20h32M20 4v32" />
              <circle cx="20" cy="20" r="6" />
            </svg>
            <span className="relative z-10 drop-shadow-xs">{computedInitials}</span>
          </div>
        )}
      </div>

      {showFlagBadge && flagEmoji && (
        <span
          className="absolute -bottom-1 -right-1 text-xs sm:text-sm drop-shadow-md rounded-full bg-surface/90 px-0.5 border border-border/60"
          title={`Nationality: ${flagEmoji}`}
          aria-hidden="true"
        >
          {flagEmoji}
        </span>
      )}
    </div>
  );
}
