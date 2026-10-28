"use client";

import React from "react";
import type { TicTacToeStats } from "../domain/types";
import { formatElapsedDuration } from "../domain/rules";
import { useTranslation } from "@/lib/i18n";

interface GameStatsProps {
  stats: TicTacToeStats;
  elapsedMs?: number;
}

export function GameStats({ stats, elapsedMs }: GameStatsProps) {
  const { t } = useTranslation();
  const scoreValue = typeof stats.score === "number" ? stats.score : stats.score?.totalScore ?? 0;
  const progressPercent = Math.min(Math.round((stats.correctMoves / 9) * 100), 100);
  const safeAccuracy =
    stats.totalAttempts > 0 && stats.accuracy !== null && !Number.isNaN(stats.accuracy)
      ? stats.accuracy
      : 0;
  const formattedTime = formatElapsedDuration(elapsedMs ?? stats.elapsedMs ?? 0);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-2.5 mb-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {/* 1. Cells Solved / Grid Progress */}
        <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
              {t("game.ticTacToe.stats.solved")}
            </span>
            <span className="text-[10px] font-mono font-bold text-primary">
              {progressPercent}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight">
              {stats.correctMoves}
            </span>
            <span className="text-xs text-muted-foreground font-semibold">/ 9</span>
          </div>
          <div className="w-full bg-surface-elevated h-1.5 rounded-full mt-2 overflow-hidden border border-border/40">
            <div
              className="bg-primary h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 2. Tactical Score */}
        <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
              {t("game.ticTacToe.stats.score")}
            </span>
            <span className="text-xs text-primary">⚡</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-primary tabular-nums tracking-tight drop-shadow-xs">
              {scoreValue}
            </span>
            <span className="text-xs text-muted-foreground font-semibold">pts</span>
          </div>
          <span className="text-[10px] text-muted-foreground font-medium truncate mt-2">
            {typeof stats.score === "object"
              ? `${stats.score.baseScore} base • ${stats.score.speedBonus} bonus`
              : "Solve grid"}
          </span>
        </div>

        {/* 3. Accuracy & Attempts Breakdown */}
        <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
              {t("game.ticTacToe.stats.accuracy")}
            </span>
            <span className="text-xs">🎯</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight">
              {safeAccuracy}%
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground font-medium truncate mt-2 tabular-nums">
            ✓ {stats.correctMoves} • ✕ {stats.incorrectMoves} ({stats.totalAttempts})
          </span>
        </div>

        {/* 4. Session Elapsed Timer */}
        <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
              {t("game.ticTacToe.stats.timer")}
            </span>
            <span className="text-xs">⏱️</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span
              data-testid="singleplayer-timer"
              className="text-xl sm:text-2xl font-black text-foreground font-mono tabular-nums tracking-tight"
            >
              {formattedTime}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground font-medium truncate mt-2">
            {t("game.ticTacToe.stats.attempts")}: {stats.totalAttempts}
          </span>
        </div>
      </div>

      {/* Unified Accuracy / Correct / Wrong / Total Summary Bar */}
      <div
        data-testid="stats-summary-bar"
        className="w-full px-3.5 py-2 rounded-xl bg-surface/60 border border-border/70 text-[11px] sm:text-xs font-bold text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 tabular-nums"
      >
        <span>
          {t("game.ticTacToe.stats.summaryLine", {
            accuracy: safeAccuracy,
            correct: stats.correctMoves,
            wrong: stats.incorrectMoves,
            total: stats.totalAttempts,
          })}
        </span>
      </div>
    </div>
  );
}
