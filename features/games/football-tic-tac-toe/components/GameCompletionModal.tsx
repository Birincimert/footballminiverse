"use client";

import React from "react";
import type { GridCell, TicTacToeStats } from "../domain/types";

interface GameCompletionModalProps {
  isOpen: boolean;
  stats: TicTacToeStats;
  grid: GridCell[][];
  onRestart: () => void;
  onSwitchBoard: () => void;
}

export function GameCompletionModal({
  isOpen,
  stats,
  grid,
  onRestart,
  onSwitchBoard,
}: GameCompletionModalProps) {
  if (!isOpen) return null;

  const scoreValue = typeof stats.score === "number" ? stats.score : stats.score?.totalScore ?? 0;
  const allClaimedPlayers = grid.flatMap((row) =>
    row.map((cell) => cell.occupiedBy).filter((p): p is NonNullable<typeof p> => p !== null)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-primary/40 bg-surface-elevated shadow-2xl shadow-primary/20 p-6 sm:p-8 text-center animate-in zoom-in-95 duration-300">
        {/* Celebration Trophy Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/30 text-primary shadow-lg shadow-primary/10 mb-4">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
        </div>

        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          Grid Conquered!
        </span>
        <h2 id="completion-modal-title" className="text-2xl sm:text-3xl font-extrabold text-foreground mt-1">
          Tactical Mastery Completed
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-sm mx-auto">
          You successfully solved all 9 intersections across Europe&apos;s elite clubs and football powerhouses.
        </p>

        {/* Stats Summary Box */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 my-6 p-4 rounded-xl bg-surface border border-border">
          <div className="flex flex-col">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase">
              Final Score
            </span>
            <span className="text-xl sm:text-2xl font-black text-primary tabular-nums mt-0.5">
              {scoreValue}
            </span>
          </div>
          <div className="flex flex-col border-x border-border">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase">
              Accuracy
            </span>
            <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums mt-0.5">
              {stats.accuracy !== null ? `${stats.accuracy}%` : "—"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase">
              Completed Lines
            </span>
            <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums mt-0.5">
              {stats.completedLines}
            </span>
          </div>
        </div>

        {/* Mini Player Roster Grid */}
        <div className="mb-6 text-left">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
            Your Winning Grid Lineup
          </span>
          <div className="grid grid-cols-3 gap-1.5 p-2 rounded-xl bg-surface/50 border border-border text-xs">
            {allClaimedPlayers.map((player, idx) => (
              <div
                key={`${player.id}-${idx}`}
                className="p-1.5 rounded-lg bg-surface border border-border/80 flex items-center gap-1.5 truncate"
              >
                <span>{player.nationality.flagEmoji}</span>
                <span className="truncate font-semibold text-foreground text-[11px]">
                  {player.displayName}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="w-full sm:flex-1 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 hover:brightness-110 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onSwitchBoard}
            className="w-full sm:flex-1 inline-flex h-11 items-center justify-center rounded-xl bg-surface-elevated px-4 text-sm font-bold text-foreground border border-border hover:border-primary/50 hover:bg-surface transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            New Grid Challenge &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
