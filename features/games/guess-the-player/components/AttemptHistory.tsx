"use client";

import React from "react";
import type { GuessAttempt } from "../domain/types";
import { PlayerAvatar } from "@/components/football";
import { useTranslation } from "@/lib/i18n";

interface AttemptHistoryProps {
  attempts: GuessAttempt[];
}

export function AttemptHistory({ attempts }: AttemptHistoryProps) {
  const { t } = useTranslation();

  if (attempts.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="history-heading" className="mb-6 rounded-2xl border border-border bg-surface/70 p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 id="history-heading" className="text-base font-bold text-foreground flex items-center gap-2">
          <span>📋</span>
          <span>{t("game.guessThePlayer.history.title")}</span>
        </h2>
        <span className="text-xs text-muted-foreground font-semibold">
          {attempts.length} {t("game.guessThePlayer.completion.attempts")}
        </span>
      </div>

      <div className="space-y-3">
        {attempts.map((attempt, index) => {
          const { feedback, player, isCorrect } = attempt;

          return (
            <div
              key={attempt.timestamp || index}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                isCorrect
                  ? "bg-emerald-500/10 border-emerald-500/40 shadow-xs"
                  : "bg-surface-elevated border-border/70"
              }`}
            >
              {/* Left: Attempt Number, Avatar & Name */}
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface border border-border text-xs font-bold text-muted-foreground">
                  #{attempt.attemptNumber}
                </span>

                <PlayerAvatar
                  playerId={player.id}
                  name={player.displayName}
                  src={player.avatarUrl}
                  size="sm"
                  className="h-10 w-10 shrink-0 rounded-full border border-border"
                />

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {player.displayName}
                    </span>
                    <span className="text-xs">{player.nationality?.flagEmoji || "🌐"}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {player.positionCategory}
                  </span>
                </div>
              </div>

              {/* Right: 4 Proximity Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                {/* 1. Nationality Chip */}
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold border ${
                    feedback.isSameNationality
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-surface text-muted-foreground/80 border-border/60"
                  }`}
                  title={
                    feedback.isSameNationality
                      ? t("game.guessThePlayer.feedback.sameNationality")
                      : t("game.guessThePlayer.feedback.diffNationality")
                  }
                >
                  <span>{feedback.isSameNationality ? "✓" : "✗"}</span>
                  <span>{t("game.guessThePlayer.clues.nationality")}</span>
                </span>

                {/* 2. Position Chip */}
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold border ${
                    feedback.isSamePosition
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-surface text-muted-foreground/80 border-border/60"
                  }`}
                  title={
                    feedback.isSamePosition
                      ? t("game.guessThePlayer.feedback.samePosition")
                      : t("game.guessThePlayer.feedback.diffPosition")
                  }
                >
                  <span>{feedback.isSamePosition ? "✓" : "✗"}</span>
                  <span>{t("game.guessThePlayer.clues.position")}</span>
                </span>

                {/* 3. Era Chip */}
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold border ${
                    feedback.isSameEra
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-surface text-muted-foreground/80 border-border/60"
                  }`}
                  title={
                    feedback.isSameEra
                      ? t("game.guessThePlayer.feedback.sameEra")
                      : t("game.guessThePlayer.feedback.diffEra")
                  }
                >
                  <span>{feedback.isSameEra ? "✓" : "✗"}</span>
                  <span>{t("game.guessThePlayer.clues.birthEra")}</span>
                </span>

                {/* 4. Shared Club Chip */}
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold border ${
                    feedback.hasSharedClub
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-surface text-muted-foreground/80 border-border/60"
                  }`}
                  title={
                    feedback.hasSharedClub
                      ? t("game.guessThePlayer.feedback.sharedClub")
                      : t("game.guessThePlayer.feedback.noSharedClub")
                  }
                >
                  <span>{feedback.hasSharedClub ? "✓" : "✗"}</span>
                  <span>{t("game.guessThePlayer.feedback.sharedClub")}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
