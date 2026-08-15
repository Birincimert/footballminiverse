import React from "react";
import type { GameStats as GameStatsType } from "../domain/types";

interface GameStatsProps {
  stats: GameStatsType;
}

export function GameStats({ stats }: GameStatsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {/* Cells Solved */}
      <div className="flex flex-col p-3 rounded-xl bg-surface border border-border">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Grid Progress
        </span>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-xl sm:text-2xl font-bold text-foreground tabular-nums">
            {stats.correctMoves}
          </span>
          <span className="text-xs text-muted-foreground font-medium">/ 9 Cells</span>
        </div>
      </div>

      {/* Score */}
      <div className="flex flex-col p-3 rounded-xl bg-surface border border-border">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Tactical Score
        </span>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-xl sm:text-2xl font-bold text-primary tabular-nums">
            {stats.score}
          </span>
          <span className="text-xs text-muted-foreground font-medium">pts</span>
        </div>
      </div>

      {/* Completed Lines (Tic-Tac-Toe Lines) */}
      <div className="flex flex-col p-3 rounded-xl bg-surface border border-border">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Lines Completed
        </span>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-xl sm:text-2xl font-bold text-foreground tabular-nums">
            {stats.completedLines}
          </span>
          <span className="text-xs text-muted-foreground font-medium">3-in-a-row</span>
        </div>
      </div>

      {/* Accuracy */}
      <div className="flex flex-col p-3 rounded-xl bg-surface border border-border">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Accuracy
        </span>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-xl sm:text-2xl font-bold text-foreground tabular-nums">
            {stats.accuracy !== null ? `${stats.accuracy}%` : "—"}
          </span>
          <span className="text-xs text-muted-foreground font-medium">
            {stats.totalAttempts === 0
              ? "0 attempts"
              : `(${stats.incorrectMoves} ${stats.incorrectMoves === 1 ? "miss" : "misses"})`}
          </span>
        </div>
      </div>
    </div>
  );
}
