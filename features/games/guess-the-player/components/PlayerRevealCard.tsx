"use client";

import React from "react";
import type { GuessTargetPlayerDto } from "../domain/types";
import { PlayerAvatar } from "@/components/football";
import { useTranslation } from "@/lib/i18n";

interface PlayerRevealCardProps {
  isRevealed: boolean;
  isVictory?: boolean;
  targetPlayer?: GuessTargetPlayerDto;
  currentAttempt: number;
  maxAttempts: number;
}

export function PlayerRevealCard({
  isRevealed,
  isVictory,
  targetPlayer,
  currentAttempt,
  maxAttempts,
}: PlayerRevealCardProps) {
  const { t } = useTranslation();

  return (
    <div
      className={`relative mx-auto w-full max-w-md rounded-2xl border p-3 sm:p-4 transition-all duration-500 overflow-hidden ${
        isRevealed
          ? isVictory
            ? "border-emerald-500/50 bg-gradient-to-r from-emerald-950/30 via-surface-elevated to-surface shadow-lg shadow-emerald-500/10 animate-victory-glow"
            : "border-danger/40 bg-gradient-to-r from-danger-950/20 via-surface-elevated to-surface shadow-md"
          : "border-border/80 bg-surface/90 shadow-sm backdrop-blur-sm"
      }`}
      aria-live="polite"
    >
      <div className="flex items-center gap-3.5 sm:gap-4">
        {/* Avatar / Mystery Silhouette Frame */}
        <div className="relative shrink-0">
          {isRevealed && targetPlayer ? (
            <div className="relative animate-modal-in">
              <PlayerAvatar
                playerId={targetPlayer.id}
                name={targetPlayer.displayName}
                src={targetPlayer.avatarUrl}
                size="lg"
                className={`h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 shadow-md ${
                  isVictory ? "border-emerald-400" : "border-danger/60"
                }`}
              />
              <span
                className="absolute -bottom-1 -right-1 text-sm sm:text-base drop-shadow-md rounded-full bg-surface/90 px-1 border border-border/80"
                title={targetPlayer.nationality.name}
              >
                {targetPlayer.nationality.flagEmoji}
              </span>
            </div>
          ) : (
            <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 shadow-inner">
              <span className="text-2xl sm:text-3xl font-black text-primary/70 animate-pulse select-none">
                ?
              </span>
              <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface border border-border text-[10px] text-muted-foreground">
                🔒
              </span>
            </div>
          )}
        </div>

        {/* Identity & Status Details */}
        <div className="min-w-0 flex-1">
          {isRevealed && targetPlayer ? (
            <div className="space-y-0.5 animate-modal-in">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    isVictory
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-danger/15 text-danger border-danger/30"
                  }`}
                >
                  {isVictory
                    ? t("game.guessThePlayer.completion.victoryTitle")
                    : t("game.guessThePlayer.feedback.gameOverTitle")}
                </span>
                <span className="text-xs text-muted-foreground">
                  {targetPlayer.nationality.name}
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-extrabold text-foreground truncate tracking-tight">
                {targetPlayer.displayName}
              </h3>

              <p className="text-xs text-muted-foreground truncate">
                {targetPlayer.positionCategory}
                {targetPlayer.specificPosition && targetPlayer.specificPosition !== targetPlayer.positionCategory
                  ? ` · ${targetPlayer.specificPosition}`
                  : ""}
                {targetPlayer.birthYear ? ` · ${targetPlayer.birthYear}` : ""}
              </p>

              {targetPlayer.currentClubName && (
                <p className="text-[11px] font-semibold text-primary truncate">
                  ● {targetPlayer.currentClubName}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-ping" />
                  {t("game.guessThePlayer.mysteryPlayer")}
                </span>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {t("game.guessThePlayer.attemptsUsed", {
                    current: currentAttempt,
                    max: maxAttempts,
                  })}
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-black text-foreground/80 tracking-widest select-none">
                ? ? ? ? ? ? ? ?
              </h3>

              <p className="text-xs text-muted-foreground">
                {t("game.guessThePlayer.clues.subtitle")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
