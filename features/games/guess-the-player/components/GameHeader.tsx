"use client";

import React from "react";
import type { GameDifficulty, GameMode } from "../../core";
import { GUESS_THE_PLAYER_DIFFICULTIES } from "../domain/difficulty";
import { useTranslation } from "@/lib/i18n";

interface GameHeaderProps {
  difficulty: GameDifficulty;
  mode: GameMode;
  currentAttempt: number;
  maxAttempts: number;
  isGameOver: boolean;
  score: number;
  onSelectDifficulty: (diff: GameDifficulty) => void;
  onSelectMode: (mode: GameMode) => void;
  onNewGame: () => void;
  onGiveUp: () => void;
}

export function GameHeader({
  difficulty,
  mode,
  currentAttempt,
  maxAttempts,
  isGameOver,
  score,
  onSelectDifficulty,
  onSelectMode,
  onNewGame,
  onGiveUp,
}: GameHeaderProps) {
  const { t } = useTranslation();

  const difficulties: GameDifficulty[] = ["easy", "medium", "hard", "expert"];
  const remaining = Math.max(0, maxAttempts - currentAttempt);

  return (
    <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-surface/80 p-4 sm:p-6 shadow-sm backdrop-blur-sm">
      {/* Top row: Game Title, Category, and Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              {t("discovery.games.guessThePlayer.category")}
            </span>
            {mode === "daily" && (
              <span className="inline-flex items-center rounded-full border border-warning/30 bg-warning/10 px-2.5 py-0.5 text-xs font-semibold text-warning">
                {t("mode.daily")}
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {t("game.guessThePlayer.title")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t("game.guessThePlayer.instructions")}
          </p>
        </div>

        {/* Top Right Controls */}
        <div className="flex items-center gap-2">
          {!isGameOver && currentAttempt > 0 && (
            <button
              type="button"
              onClick={onGiveUp}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-border/80 bg-surface-elevated px-3 text-xs font-medium text-muted-foreground hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
              aria-label={t("game.guessThePlayer.giveUp")}
            >
              {t("game.guessThePlayer.giveUp")}
            </button>
          )}

          <button
            type="button"
            onClick={onNewGame}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-sm hover:brightness-110 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={t("game.guessThePlayer.newGame")}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
              <path d="M8 16H3v5" />
            </svg>
            <span>{t("game.guessThePlayer.newGame")}</span>
          </button>
        </div>
      </div>

      {/* Middle row: Mode Switcher & Difficulty Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60">
        {/* Mode Tabs */}
        <div className="inline-flex rounded-xl bg-surface-elevated p-1 border border-border" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "single-player"}
            onClick={() => onSelectMode("single-player")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              mode === "single-player"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("mode.singlePlayer")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "daily"}
            onClick={() => onSelectMode("daily")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              mode === "daily"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("mode.daily")}
          </button>
        </div>

        {/* Difficulty Selector */}
        {mode !== "daily" && (
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Game Difficulty">
            {difficulties.map((diff) => {
              const isSelected = difficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectDifficulty(diff)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-primary/20 text-primary border border-primary/40 font-bold"
                      : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground border border-transparent"
                  }`}
                >
                  {t(`difficulty.${diff}`)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom row: Attempt Indicators & Score Ticker */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60">
        {/* Attempt Indicators */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t("game.guessThePlayer.attemptsUsed", { current: currentAttempt, max: maxAttempts })}:
          </span>
          <div className="flex items-center gap-1.5" aria-label={`${remaining} attempts remaining`}>
            {Array.from({ length: maxAttempts }).map((_, idx) => {
              const isUsed = idx < currentAttempt;
              const isCurrent = idx === currentAttempt && !isGameOver;

              return (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full transition-all duration-300 ${
                    isUsed
                      ? "bg-danger/80 border border-danger shadow-xs"
                      : isCurrent
                      ? "bg-primary border-2 border-primary-foreground ring-2 ring-primary/40 animate-pulse"
                      : "bg-surface-elevated border border-border-muted"
                  }`}
                  title={
                    isUsed
                      ? `Attempt ${idx + 1} (Used)`
                      : isCurrent
                      ? `Attempt ${idx + 1} (Current)`
                      : `Attempt ${idx + 1} (Remaining)`
                  }
                />
              );
            })}
          </div>
        </div>

        {/* Live Score / Multiplier */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {t("difficulty." + difficulty)} ({GUESS_THE_PLAYER_DIFFICULTIES[difficulty]?.scoreMultiplier}x)
          </span>
          {score > 0 && (
            <div className="flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/30">
              <span>🏆</span>
              <span>{score} pts</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
