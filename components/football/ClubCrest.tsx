"use client";

import React, { useState } from "react";

export interface ClubCrestProps {
  clubId?: string | null;
  src?: string | null;
  name: string;
  shortName?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses: Record<NonNullable<ClubCrestProps["size"]>, string> = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
};

/**
 * Universal Production Club Crest Component
 * Handles verified club logos with deterministic SVG shield fallback.
 */
export function ClubCrest({
  clubId,
  src,
  name,
  shortName,
  size = "md",
  className = "",
}: ClubCrestProps) {
  const [attemptIndex, setAttemptIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  const initial = (
    shortName ||
    name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 3) ||
    "FC"
  ).toUpperCase();

  const sizeClass = sizeClasses[size];

  const candidateUrls = React.useMemo(() => {
    const list: string[] = [];
    if (src) list.push(src);
    if (clubId) {
      const safeId = clubId.replace(/[^a-zA-Z0-9_\-]/g, "_");
      // 1. Direct official transparent crest CDN
      list.push(`https://tmssl.akamaized.net/images/wappen/head/${safeId}.png`);
      // 2. Local verified WebP
      list.push(`/media/football/clubs/${safeId}/logo-256.webp`);
      list.push(`/media/football/clubs/${safeId}/logo.webp`);
      list.push(`/media/football/clubs/${safeId}/logo-128.webp`);
      // 3. Cloudflare R2 CDN
      list.push(`https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/${safeId}/logo-256.webp`);
      list.push(`https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/${safeId}/logo.webp`);
    }
    return list;
  }, [src, clubId]);

  const currentSrc = attemptIndex < candidateUrls.length ? candidateUrls[attemptIndex] : null;

  return (
    <div
      className={`relative shrink-0 select-none flex items-center justify-center ${sizeClass} ${className}`}
      aria-label={`Crest for ${name}`}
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
            <path
              d="M50 6 L88 18 L88 56 C88 78 50 94 50 94 C50 94 12 78 12 56 L12 18 Z"
              fill="#1e3a8a"
              stroke="#3b82f6"
              strokeWidth="3"
            />
            <text
              x="50"
              y="54"
              dominantBaseline="middle"
              textAnchor="middle"
              fill="#93c5fd"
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
