"use client";

import React from "react";
import type { GameDifficulty, GameMode } from "../../core";
import { DIFFICULTY_CONFIGS } from "../../core";
import { useTranslation } from "@/lib/i18n";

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
  const { t } = useTranslation();
  const difficulties: GameDifficulty[] = ["easy", "medium", "hard", "expert"];

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3.5 pb-4 mb-3 border-b border-border/80">
      {/* Top row: Badges, Title, Mode, and Grid Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          {/* Badge line */}
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {mode === "daily" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                {t("mode.daily")} {dateKey ? `• ${dateKey}` : ""}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-primary/15 text-primary border border-primary/30">
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                {t("game.ticTacToe.subtitle")}
              </span>
            )}
            <span className="text-[11px] text-muted-foreground font-medium truncate max-w-[200px] sm:max-w-xs">
              {title}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            {t("game.ticTacToe.title")}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground max-w-lg leading-relaxed">
            {description || t("game.ticTacToe.description")}
          </p>
        </div>

        {/* Top Actions: Mode Switch + Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-xl p-1 bg-surface border border-border">
            <button
              type="button"
              onClick={() => onSwitchMode("single-player")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === "single-player"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("mode.singlePlayer")}
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("daily")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === "daily"
                  ? "bg-amber-500 text-black shadow-xs font-black"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              📅 {t("mode.daily")}
            </button>
          </div>

          {/* New Random Board */}
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateNewBoard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-foreground bg-surface-elevated border border-border hover:border-primary/40 hover:bg-surface-overlay transition-all disabled:opacity-50 cursor-pointer active:scale-95"
            title={t("game.ticTacToe.actions.newBoard")}
          >
            {isGenerating ? (
              <span className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg
                className="w-3.5 h-3.5 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            )}
            <span>{t("game.ticTacToe.actions.newBoard")}</span>
          </button>

          {/* Reset Current */}
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-danger bg-surface border border-border hover:border-danger/40 hover:bg-danger/10 transition-all cursor-pointer active:scale-95"
            title={t("game.ticTacToe.actions.restart")}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            <span>{t("game.ticTacToe.actions.restart")}</span>
          </button>
        </div>
      </div>

      {/* Difficulty Selector Bar */}
      <div className="flex items-center gap-2 pt-1 overflow-x-auto pb-1">
        <span className="text-[11px] text-muted-foreground font-bold uppercase tracking-wider shrink-0">
          {t("difficulty.easy") ? "Difficulty:" : "Difficulty"}
        </span>
        <div className="flex items-center gap-1.5">
          {difficulties.map((diff) => {
            const isActive = difficulty === diff;
            const label = t(`difficulty.${diff}`) || DIFFICULTY_CONFIGS[diff].label;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => onChangeDifficulty(diff)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary shadow-xs scale-100"
                    : "bg-surface text-muted-foreground border-border hover:text-foreground hover:border-border/80"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
