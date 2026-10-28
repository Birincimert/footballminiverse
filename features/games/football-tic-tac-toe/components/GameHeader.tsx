"use client";

import React from "react";
import type { GameMode } from "../../core";
import { DIFFICULTY_CONFIGS } from "../../core";
import type { TicTacToeDifficultySelection } from "../domain/types";
import { useTranslation } from "@/lib/i18n";

interface GameHeaderProps {
  title: string;
  description: string;
  difficulty: TicTacToeDifficultySelection;
  mode: GameMode;
  dateKey?: string;
  onChangeDifficulty: (difficulty: TicTacToeDifficultySelection) => void;
  onOpenCustomSettings?: () => void;
  onOpenMultiplayerSetup?: () => void;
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
  onOpenCustomSettings,
  onOpenMultiplayerSetup,
  onSwitchMode,
  onRestart,
  onGenerateNewBoard,
  isGenerating = false,
}: GameHeaderProps) {
  const { t } = useTranslation();
  const difficulties: TicTacToeDifficultySelection[] = [
    "easy",
    "medium",
    "hard",
    "expert",
    "custom",
  ];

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
            ) : mode === "local-multiplayer" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-sky-500/15 text-sky-400 border border-sky-500/30">
                <span className="h-2 w-2 rounded-full bg-sky-400 animate-pulse" />
                {t("mode.localMultiplayer")}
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
          <div className="inline-flex flex-wrap rounded-xl p-1 bg-surface border border-border gap-0.5">
            <button
              type="button"
              onClick={() => onSwitchMode("single-player")}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === "single-player"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("mode.singlePlayer")}
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("local-multiplayer")}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === "local-multiplayer"
                  ? "bg-sky-500 text-white shadow-xs font-black"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              👥 {t("mode.localMultiplayer")}
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("daily")}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === "daily"
                  ? "bg-amber-500 text-black shadow-xs font-black"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              📅 {t("mode.daily")}
            </button>
          </div>

          {/* Match Settings Button (Local Multiplayer) */}
          {mode === "local-multiplayer" && onOpenMultiplayerSetup && (
            <button
              type="button"
              onClick={onOpenMultiplayerSetup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-sky-300 bg-sky-950/60 border border-sky-500/40 hover:bg-sky-900/60 transition-all cursor-pointer active:scale-95"
              title={t("game.ticTacToe.multiplayer.configureMatch")}
            >
              <span>⚙️</span>
              <span>{t("game.ticTacToe.multiplayer.configureMatch")}</span>
            </button>
          )}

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

      {/* Difficulty Selector Bar (Easy, Medium, Hard, Expert, Custom + Settings Icon) */}
      <div className="flex items-center gap-2 pt-1 overflow-x-auto pb-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          {difficulties.map((diff) => {
            const isActive = difficulty === diff;
            const label =
              diff === "custom"
                ? t("difficulty.custom")
                : t(`difficulty.${diff}`) || DIFFICULTY_CONFIGS[diff].label;
            return (
              <div key={diff} className="inline-flex items-center gap-1">
                <button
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
                {diff === "custom" && onOpenCustomSettings && (
                  <button
                    type="button"
                    onClick={onOpenCustomSettings}
                    aria-label={t("game.ticTacToe.custom.settingsButton")}
                    title={t("game.ticTacToe.custom.settingsButton")}
                    className={`inline-flex items-center justify-center h-7 w-7 rounded-lg border transition-all cursor-pointer ${
                      difficulty === "custom"
                        ? "bg-primary/20 text-primary border-primary/50 hover:bg-primary/30"
                        : "bg-surface text-muted-foreground border-border hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
