"use client";

import React, { useState } from "react";

export interface CompetitionBadgeProps {
  competitionId?: string | null;
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses: Record<NonNullable<CompetitionBadgeProps["size"]>, string> = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
};

/**
 * Universal Production Competition Badge Component
 * Handles verified competition/league logos with deterministic emblem fallback.
 */
export function CompetitionBadge({
  competitionId,
  src,
  name,
  size = "md",
  className = "",
}: CompetitionBadgeProps) {
  const [attemptIndex, setAttemptIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  const initial = (
    name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 3) ||
    "LGE"
  ).toUpperCase();

  const sizeClass = sizeClasses[size];

  const candidateUrls = React.useMemo(() => {
    const list: string[] = [];
    if (src) list.push(src);
    if (competitionId) {
      const safeId = competitionId.replace(/[^a-zA-Z0-9_\-]/g, "_");
      const lowerId = safeId.toLowerCase();
      // 1. Direct official tournament logo CDN
      list.push(`https://tmssl.akamaized.net/images/logo/header/${lowerId}.png`);
      // 2. Local verified WebP
      list.push(`/media/football/competitions/${safeId}/logo-256.webp`);
      list.push(`/media/football/competitions/${safeId}/logo.webp`);
      list.push(`/media/football/competitions/${safeId}/logo-128.webp`);
      // 3. Cloudflare R2 CDN
      list.push(`https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/competitions/${safeId}/logo-256.webp`);
      list.push(`https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/competitions/${safeId}/logo.webp`);
    }
    return list;
  }, [src, competitionId]);

  const currentSrc = attemptIndex < candidateUrls.length ? candidateUrls[attemptIndex] : null;

  return (
    <div
      className={`relative shrink-0 select-none flex items-center justify-center ${sizeClass} ${className}`}
      aria-label={`Badge for ${name}`}
    >
      {currentSrc ? (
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
          className={`w-full h-full object-contain transition-opacity duration-200 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : (
        <div className="relative w-full h-full flex items-center justify-center">
          <svg
            className="w-full h-full drop-shadow-xs"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="50" cy="50" r="44" fill="#78350f" stroke="#f59e0b" strokeWidth="3" />
            <text
              x="50"
              y="54"
              dominantBaseline="middle"
              textAnchor="middle"
              fill="#fef3c7"
              fontWeight="900"
              fontSize="24"
              fontFamily="sans-serif"
            >
              {initial}
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}
