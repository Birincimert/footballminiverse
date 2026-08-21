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
  xs: "w-5 h-3.5 text-[10px]",
  sm: "w-6 h-4 text-xs",
  md: "w-8 h-5.5 text-sm",
  lg: "w-10 h-7 text-base",
  xl: "w-14 h-9.5 text-xl",
};

/**
 * Normalizes various country identifiers (names, ISO codes, slug IDs) to standard flagcdn code.
 */
function normalizeCountryCode(identifier?: string | null): string {
  if (!identifier) return "";
  const clean = identifier.trim().toLowerCase();

  const nameMap: Record<string, string> = {
    england: "gb-eng",
    "gb-eng": "gb-eng",
    scotland: "gb-sct",
    "gb-sct": "gb-sct",
    wales: "gb-wls",
    "gb-wls": "gb-wls",
    "northern ireland": "gb-nir",
    "gb-nir": "gb-nir",
    "united kingdom": "gb",
    uk: "gb",
    gb: "gb",
    argentina: "ar",
    ar: "ar",
    brazil: "br",
    br: "br",
    france: "fr",
    fr: "fr",
    germany: "de",
    de: "de",
    spain: "es",
    es: "es",
    italy: "it",
    it: "it",
    portugal: "pt",
    pt: "pt",
    netherlands: "nl",
    nl: "nl",
    belgium: "be",
    be: "be",
    uruguay: "uy",
    uy: "uy",
    croatia: "hr",
    hr: "hr",
    turkey: "tr",
    türkiye: "tr",
    tr: "tr",
    colombia: "co",
    co: "co",
    morocco: "ma",
    ma: "ma",
    senegal: "sn",
    sn: "sn",
    denmark: "dk",
    dk: "dk",
    switzerland: "ch",
    ch: "ch",
    sweden: "se",
    se: "se",
    poland: "pl",
    pl: "pl",
    norway: "no",
    no: "no",
    japan: "jp",
    jp: "jp",
    austria: "at",
    at: "at",
    serbia: "rs",
    rs: "rs",
    nigeria: "ng",
    ng: "ng",
    "ivory coast": "ci",
    "cote d'ivoire": "ci",
    "côte d'ivoire": "ci",
    ci: "ci",
    usa: "us",
    "united states": "us",
    us: "us",
    mexico: "mx",
    mx: "mx",
    egypt: "eg",
    eg: "eg",
    algeria: "dz",
    dz: "dz",
    ghana: "gh",
    gh: "gh",
    cameroon: "cm",
    cm: "cm",
    "south korea": "kr",
    korea: "kr",
    kr: "kr",
    australia: "au",
    au: "au",
    canada: "ca",
    ca: "ca",
    chile: "cl",
    cl: "cl",
    paraguay: "py",
    py: "py",
    ecuador: "ec",
    ec: "ec",
    peru: "pe",
    pe: "pe",
    czechia: "cz",
    "czech republic": "cz",
    cz: "cz",
    hungary: "hu",
    hu: "hu",
    greece: "gr",
    gr: "gr",
  };

  if (nameMap[clean]) return nameMap[clean];

  // If 2 letters, return as is
  if (/^[a-z]{2}$/.test(clean)) return clean;
  if (/^[a-z]{2}-[a-z]{3}$/.test(clean)) return clean;

  return clean.slice(0, 2);
}

/**
 * Universal Production Country Flag Component
 * Resolution Priority:
 * 1. Standard Vector FlagCDN SVG (`https://flagcdn.com/{code}.svg`)
 * 2. Secondary Vector Flag CDN (`https://purecatamphetamine.github.io/country-flag-icons/3x2/{CODE}.svg`)
 * 3. High-Contrast Deterministic SVG Badge Fallback (Eliminates Windows emoji letter boxes)
 */
export function CountryFlag({
  countryCode,
  countryId,
  name,
  size = "md",
  className = "",
}: CountryFlagProps) {
  const [attemptIndex, setAttemptIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  const sizeClass = sizeClasses[size];
  const normalizedCode = normalizeCountryCode(countryCode || countryId || name);
  const upperCode = (normalizedCode.includes("-") ? normalizedCode.split("-")[1] : normalizedCode).toUpperCase();

  const candidateUrls = React.useMemo(() => {
    const code = normalizeCountryCode(countryCode || countryId || name);
    if (!code) return [];
    const urls: string[] = [];

    // 1. Primary Vector SVG from FlagCDN (instant, sharp, includes UK home nations gb-eng, gb-sct, etc.)
    urls.push(`https://flagcdn.com/${code}.svg`);

    // 2. Secondary Vector CDN for 2-letter ISO codes
    if (/^[a-z]{2}$/.test(code)) {
      urls.push(`https://purecatamphetamine.github.io/country-flag-icons/3x2/${code.toUpperCase()}.svg`);
    }

    return urls;
  }, [countryCode, countryId, name]);

  const currentSrc = attemptIndex < candidateUrls.length ? candidateUrls[attemptIndex] : null;

  return (
    <div
      className={`relative shrink-0 select-none inline-flex items-center justify-center overflow-hidden rounded-xs border border-border/40 shadow-xs bg-surface ${sizeClass} ${className}`}
      aria-label={`Flag of ${name}`}
      title={name}
    >
      {currentSrc ? (
        <img
          key={currentSrc}
          src={currentSrc}
          alt={`Flag of ${name}`}
          loading="lazy"
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            setIsLoaded(false);
            setAttemptIndex((prev) => prev + 1);
          }}
          className={`w-full h-full object-cover transition-opacity duration-150 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-surface-elevated text-foreground font-mono font-black text-[9px] uppercase tracking-tighter">
          {upperCode.slice(0, 3) || "NAT"}
        </div>
      )}
    </div>
  );
}

