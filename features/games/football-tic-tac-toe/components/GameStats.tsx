"use client";

import React from "react";
import type { TicTacToeStats } from "../domain/types";

interface GameStatsProps {
  stats: TicTacToeStats;
}

export function GameStats({ stats }: GameStatsProps) {
  const scoreValue = typeof stats.score === "number" ? stats.score : stats.score?.totalScore ?? 0;
  const progressPercent = Math.min(Math.round((stats.correctMoves / 9) * 100), 100);

  return (
    <div className="w-full max-w-2xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
      {/* 1. Cells Solved / Grid Progress */}
      <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
            Grid Progress
          </span>
          <span className="text-[10px] font-mono font-bold text-primary">
            {progressPercent}%
          </span>
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight">
            {stats.correctMoves}
          </span>
          <span className="text-xs text-muted-foreground font-semibold">/ 9 cells</span>
        </div>
        {/* Visual Progress Bar */}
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
            Tactical Score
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
          {typeof stats.score === "object" ? `${stats.score.baseScore} base • ${stats.score.speedBonus} bonus` : "Solve grid"}
        </span>
      </div>

      {/* 3. Completed Lines (3-in-a-row) */}
      <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
            Lines Formed
          </span>
          <span className="text-xs">🎯</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight">
            {stats.completedLines}
          </span>
          <span className="text-xs text-muted-foreground font-semibold">/ 8 max</span>
        </div>
        <span className="text-[10px] text-muted-foreground font-medium truncate mt-2">
          {stats.completedLines > 0 ? "3-in-a-row bonus" : "Connect 3 in a row"}
        </span>
      </div>

      {/* 4. Accuracy */}
      <div className="flex flex-col justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-surface/80 border border-border/80 shadow-xs backdrop-blur-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">
            Accuracy
          </span>
          <span className="text-xs">📊</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight">
            {stats.accuracy !== null ? `${stats.accuracy}%` : "—"}
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground font-medium truncate mt-2">
          {stats.totalAttempts === 0
            ? "0 attempts"
            : `${stats.incorrectMoves} ${stats.incorrectMoves === 1 ? "miss" : "misses"}`}
        </span>
      </div>
    </div>
  );
}

