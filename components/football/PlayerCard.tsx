"use client";

import React from "react";
import { PlayerAvatar } from "./PlayerAvatar";
import { CountryFlag } from "./CountryFlag";

export interface PlayerCardProps {
  id: string;
  name: string;
  slug?: string | null;
  position?: string | null;
  specificPosition?: string | null;
  nationalityCode?: string | null;
  nationalityName?: string | null;
  nationalityFlagEmoji?: string | null;
  currentClubName?: string | null;
  marketValueEur?: number | null;
  isRetired?: boolean;
  avatarUrl?: string | null;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
}

function formatMarketValue(val: number | null | undefined): string {
  if (val == null || val <= 0) return "-";
  if (val >= 1_000_000) {
    const m = val / 1_000_000;
    return `€${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (val >= 1_000) {
    return `€${(val / 1_000).toFixed(0)}K`;
  }
  return `€${val.toLocaleString()}`;
}

/**
 * Universal Shared Player Card Component
 * Standard presentation card across all FootballMiniverse games and rosters.
 */
export function PlayerCard({
  id,
  name,
  slug,
  position,
  specificPosition,
  nationalityCode,
  nationalityName,
  nationalityFlagEmoji,
  currentClubName,
  marketValueEur,
  isRetired = false,
  avatarUrl,
  selected = false,
  onClick,
  className = "",
  size = "md",
}: PlayerCardProps) {
  const isInteractive = Boolean(onClick);

  const paddingClass = size === "sm" ? "p-2.5 gap-2.5" : size === "lg" ? "p-4 gap-4" : "p-3 gap-3";
  const avatarSize = size === "sm" ? "sm" : size === "lg" ? "lg" : "md";
  const titleSize = size === "sm" ? "text-xs" : size === "lg" ? "text-base" : "text-sm";

  return (
    <div
      role={isInteractive ? "button" : "article"}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (isInteractive && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`relative flex items-center rounded-xl border transition-all duration-150 ${paddingClass} ${
        selected
          ? "border-emerald-500 bg-emerald-500/10 shadow-sm shadow-emerald-500/20 ring-1 ring-emerald-500"
          : "border-border/70 bg-surface hover:border-border hover:bg-surface-elevated/70"
      } ${isInteractive ? "cursor-pointer active:scale-[0.99] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500" : ""} ${className}`}
    >
      <PlayerAvatar
        playerId={id}
        slug={slug}
        src={avatarUrl}
        name={name}
        flagEmoji={nationalityFlagEmoji || undefined}
        size={avatarSize}
        showFlagBadge={Boolean(nationalityFlagEmoji)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`font-semibold text-foreground truncate ${titleSize}`}>
            {name}
          </span>
          {isRetired && (
            <span className="shrink-0 text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              Ret
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground min-w-0">
          {position && (
            <span className="font-medium text-emerald-400 truncate">
              {specificPosition || position}
            </span>
          )}
          {currentClubName && (
            <>
              <span className="opacity-40">•</span>
              <span className="truncate">{currentClubName}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0 gap-1 pl-2">
        {marketValueEur != null && marketValueEur > 0 && (
          <span className="font-mono text-xs font-semibold text-emerald-400">
            {formatMarketValue(marketValueEur)}
          </span>
        )}
        {nationalityCode && (
          <CountryFlag
            countryCode={nationalityCode}
            name={nationalityName || nationalityCode}
            flagEmoji={nationalityFlagEmoji || undefined}
            size="xs"
          />
        )}
      </div>
    </div>
  );
}
