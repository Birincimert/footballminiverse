"use client";

import React from "react";
import type { LocalMultiplayerState } from "../domain/types";
import { formatElapsedDuration } from "../domain/rules";
import { useTranslation } from "@/lib/i18n";

interface MultiplayerScoreboardProps {
  state: LocalMultiplayerState;
  remainingMs: number;
  onDeclareDraw: () => void;
  onOpenSettings: () => void;
}

export function MultiplayerScoreboard({
  state,
  remainingMs,
  onDeclareDraw,
  onOpenSettings,
}: MultiplayerScoreboardProps) {
  const { t } = useTranslation();
  const isBlueTurn = state.activeTeam === "BLUE";
  const activeTeamName = isBlueTurn ? state.config.blueTeamName : state.config.redTeamName;
  const remainingSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const isUrgent = remainingSeconds <= 5 && state.roundStatus === "PLAYING";
  const formattedCountdown = formatElapsedDuration(Math.max(0, remainingSeconds * 1000));

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-2.5 mb-4">
      {/* Main Scoreboard Bar: BLUE TEAM  1 — 0  RED TEAM */}
      <div
        data-testid="multiplayer-scoreboard"
        className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 p-3 sm:p-4 rounded-2xl bg-surface/90 border border-border shadow-md"
      >
        {/* Blue Team Card */}
        <div
          className={`flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl border transition-all ${
            isBlueTurn
              ? "bg-sky-950/60 border-sky-400 ring-2 ring-sky-500/40 shadow-md shadow-sky-950/50"
              : "bg-surface-elevated/60 border-border/70 opacity-80"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base sm:text-lg shrink-0" aria-hidden="true">
              🔵
            </span>
            <div className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-wider text-sky-400">
                {t("game.ticTacToe.multiplayer.blueBadge")}
              </span>
              <span className="block text-xs sm:text-sm font-black text-foreground truncate">
                {state.config.blueTeamName}
              </span>
            </div>
          </div>
          <span
            data-testid="blue-team-score"
            className="text-2xl sm:text-3xl font-black text-sky-400 tabular-nums px-1"
          >
            {state.blueScore}
          </span>
        </div>

        {/* Center Divider & Round Badge */}
        <div className="flex flex-col items-center justify-center px-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-0.5 rounded-full bg-surface-elevated border border-border">
            {t("game.ticTacToe.multiplayer.roundLabel", { round: state.roundNumber })}
          </span>
          <span className="text-lg font-black text-muted-foreground my-0.5">—</span>
        </div>

        {/* Red Team Card */}
        <div
          className={`flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl border transition-all ${
            !isBlueTurn
              ? "bg-rose-950/60 border-rose-400 ring-2 ring-rose-500/40 shadow-md shadow-rose-950/50"
              : "bg-surface-elevated/60 border-border/70 opacity-80"
          }`}
        >
          <span
            data-testid="red-team-score"
            className="text-2xl sm:text-3xl font-black text-rose-400 tabular-nums px-1"
          >
            {state.redScore}
          </span>
          <div className="flex items-center gap-2 min-w-0 text-right">
            <div className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-wider text-rose-400">
                {t("game.ticTacToe.multiplayer.redBadge")}
              </span>
              <span className="block text-xs sm:text-sm font-black text-foreground truncate">
                {state.config.redTeamName}
              </span>
            </div>
            <span className="text-base sm:text-lg shrink-0" aria-hidden="true">
              🔴
            </span>
          </div>
        </div>
      </div>

      {/* Active Turn Banner + Countdown Timer + Quick Actions */}
      <div
        role="status"
        aria-live="polite"
        className={`w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-all ${
          isBlueTurn
            ? "bg-sky-950/50 border-sky-500/50 text-sky-200"
            : "bg-rose-950/50 border-rose-500/50 text-rose-200"
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm sm:text-base" aria-hidden="true">
            {isBlueTurn ? "🔵" : "🔴"}
          </span>
          <span data-testid="active-turn-indicator" className="text-xs sm:text-sm font-black tracking-tight">
            {t("game.ticTacToe.multiplayer.turnIndicator", { team: activeTeamName })}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Turn Countdown Timer */}
          <div
            data-testid="multiplayer-turn-timer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs sm:text-sm font-black border tabular-nums ${
              isUrgent
                ? "bg-rose-600 text-white border-rose-300 animate-pulse"
                : "bg-background/80 text-foreground border-border"
            }`}
          >
            <span>⏱️</span>
            <span>{formattedCountdown}</span>
          </div>

          <button
            type="button"
            onClick={onDeclareDraw}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-elevated/90 hover:bg-surface text-muted-foreground hover:text-foreground border border-border transition-colors cursor-pointer"
          >
            {t("game.ticTacToe.multiplayer.endRoundDraw")}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="px-2 py-1 rounded-lg text-[11px] font-bold bg-surface-elevated/90 hover:bg-surface text-muted-foreground hover:text-foreground border border-border transition-colors cursor-pointer"
            title={t("game.ticTacToe.multiplayer.configureMatch")}
            aria-label={t("game.ticTacToe.multiplayer.configureMatch")}
          >
            ⚙️
          </button>
        </div>
      </div>
    </div>
  );
}

