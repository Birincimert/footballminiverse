"use client";

import React from "react";
import type { GameDifficulty, GameMode } from "../../core";
import { DIFFICULTY_CONFIGS } from "../../core";

interface GameHeaderProps {
  title: string;
  description: string;
  difficulty: GameDifficulty;
  mode: GameMode;
  dateKey?: string;
  onChangeDifficulty: (difficulty: GameDifficulty) => void;
  onSwitchMode: (mode: GameMode) => void;
  onRestart: () => void;
  onGenerateNewBoard: () => void;
  isGenerating?: boolean;
}

export function GameHeader({
  title,
  description,
  difficulty,
  mode,
  dateKey,
  onChangeDifficulty,
  onSwitchMode,
  onRestart,
  onGenerateNewBoard,
  isGenerating = false,
}: GameHeaderProps) {
  const difficulties: GameDifficulty[] = ["easy", "medium", "hard", "expert"];

  return (
    <div className="flex flex-col gap-4 pb-6 border-b border-border/70">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            {mode === "daily" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                Daily Challenge &bull; {dateKey}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Tactical Grid
              </span>
            )}
            <span className="text-xs text-muted-foreground font-medium">
              {title}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Football <span className="text-primary">Tic-Tac-Toe</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-xl">
            {description}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-xl p-1 bg-surface border border-border">
            <button
              type="button"
              onClick={() => onSwitchMode("single-player")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                mode === "single-player"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Classic
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("daily")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                mode === "daily"
                  ? "bg-amber-500 text-black shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              📅 Daily
            </button>
          </div>

          {/* New Random Board */}
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateNewBoard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-foreground bg-surface-elevated border border-border hover:border-primary/40 hover:bg-surface-overlay transition-colors disabled:opacity-50"
            title="Generate a brand new random grid"
          >
            {isGenerating ? (
              <span className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-3.5 h-3.5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
            New Grid
          </button>

          {/* Reset Current */}
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-foreground bg-surface-elevated border border-border hover:border-danger/40 hover:text-danger hover:bg-surface-overlay transition-colors"
            title="Clear placements on current grid"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Reset
          </button>
        </div>
      </div>

      {/* Difficulty Selector Bar */}
      <div className="flex items-center gap-2 pt-2">
        <span className="text-xs text-muted-foreground font-semibold">Difficulty:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {difficulties.map((diff) => {
            const isActive = difficulty === diff;
            const conf = DIFFICULTY_CONFIGS[diff];
            return (
              <button
                key={diff}
                type="button"
                onClick={() => onChangeDifficulty(diff)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-surface text-muted-foreground border-border hover:text-foreground hover:border-border/80"
                }`}
              >
                {conf.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
