"use client";

import React from "react";
import { ClubCrest } from "./ClubCrest";
import { CompetitionBadge } from "./CompetitionBadge";
import { CountryFlag } from "./CountryFlag";

export interface EntityBadgeProps {
  type: "club" | "country" | "competition" | "position" | "stat";
  id?: string;
  name: string;
  code?: string;
  flagEmoji?: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  subtext?: string;
}

export function EntityBadge({
  type,
  id,
  name,
  code,
  flagEmoji,
  logoUrl,
  size = "md",
  className = "",
  subtext,
}: EntityBadgeProps) {
  const textSize = size === "sm" ? "text-xs" : size === "lg" ? "text-base" : "text-sm";
  const iconSize = size === "sm" ? "xs" : size === "lg" ? "md" : "sm";

  return (
    <div className={`inline-flex items-center gap-2 rounded-lg border border-border/60 bg-surface/80 px-2.5 py-1.5 shadow-xs ${className}`}>
      {type === "club" && (
        <ClubCrest
          clubId={id || name}
          name={name}
          src={logoUrl}
          size={iconSize}
        />
      )}
      {type === "country" && (
        <CountryFlag
          countryCode={code || id || name}
          name={name}
          flagEmoji={flagEmoji}
          size={iconSize}
        />
      )}
      {type === "competition" && (
        <CompetitionBadge
          competitionId={id || name}
          name={name}
          src={logoUrl}
          size={iconSize}
        />
      )}
      {type === "position" && (
        <div className="flex h-6 w-6 items-center justify-center rounded bg-emerald-500/20 text-[10px] font-black text-emerald-400">
          {name.slice(0, 3).toUpperCase()}
        </div>
      )}

      <div className="flex flex-col min-w-0">
        <span className={`font-semibold text-foreground truncate ${textSize}`}>{name}</span>
        {subtext && <span className="text-[11px] text-muted-foreground truncate">{subtext}</span>}
      </div>
    </div>
  );
}
