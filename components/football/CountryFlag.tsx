"use client";

import React, { useState } from "react";

export interface CountryFlagProps {
  countryCode?: string | null;
  countryId?: string | null;
  flagEmoji?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses: Record<NonNullable<CountryFlagProps["size"]>, string> = {
  xs: "w-5 h-4 text-xs",
  sm: "w-6 h-4.5 text-sm",
  md: "w-8 h-6 text-base",
  lg: "w-10 h-7 text-lg",
  xl: "w-14 h-10 text-2xl",
};

/**
 * Universal Production Country Flag Component
 * Resolution Priority:
 * 1. Verified WebP Flag Asset
 * 2. Country Flag Emoji
 * 3. ISO Code / International Crest Fallback
 */
export function CountryFlag({
  countryCode,
  countryId,
  flagEmoji,
  name,
  size = "md",
  className = "",
}: CountryFlagProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const sizeClass = sizeClasses[size];
  const lookupKey = (countryCode || countryId || "").toUpperCase();

  const effectiveSrc = lookupKey
    ? `/media/football/countries/${lookupKey.replace(/[^a-zA-Z0-9_\-]/g, "_")}/flag-128.webp`
    : null;

  const shouldShowImage = effectiveSrc && !hasError;

  return (
    <div
      className={`relative shrink-0 select-none inline-flex items-center justify-center overflow-hidden rounded-xs ${sizeClass} ${className}`}
      aria-label={`Flag of ${name}`}
      title={name}
    >
      {shouldShowImage ? (
        <img
          src={effectiveSrc}
          alt={name}
          loading="lazy"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : flagEmoji ? (
        <span className="leading-none drop-shadow-xs">{flagEmoji}</span>
      ) : (
        <span className="font-mono font-black text-[10px] uppercase text-muted-foreground">
          {lookupKey.slice(0, 3) || "GL"}
        </span>
      )}
    </div>
  );
}
