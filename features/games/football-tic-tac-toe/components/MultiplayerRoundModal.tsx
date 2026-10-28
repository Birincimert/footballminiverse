"use client";

import React from "react";
import type { LocalMultiplayerState } from "../domain/types";
import { useTranslation } from "@/lib/i18n";

interface MultiplayerRoundModalProps {
  isOpen: boolean;
  state: LocalMultiplayerState;
  onNextRound: () => void;
  onOpenSettings: () => void;
}

export function MultiplayerRoundModal({
  isOpen,
  state,
  onNextRound,
  onOpenSettings,
}: MultiplayerRoundModalProps) {
  const { t } = useTranslation();

  if (!isOpen || state.roundStatus !== "ROUND_OVER") return null;

  const isBlueWin = state.roundOutcome === "BLUE_WIN";
  const isRedWin = state.roundOutcome === "RED_WIN";
  const winnerName = isBlueWin
    ? state.config.blueTeamName
    : isRedWin
    ? state.config.redTeamName
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="multiplayer-round-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl sm:rounded-3xl border border-primary/50 bg-surface-elevated shadow-2xl shadow-primary/20 p-5 sm:p-7 text-center animate-modal-in">
        {/* Badge Icon */}
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border text-3xl mb-3 shadow-lg ${
            isBlueWin
              ? "bg-sky-500/20 border-sky-400/50 text-sky-400 shadow-sky-950/50"
              : isRedWin
              ? "bg-rose-500/20 border-rose-400/50 text-rose-400 shadow-rose-950/50"
              : "bg-amber-500/20 border-amber-400/50 text-amber-400 shadow-amber-950/50"
          }`}
        >
          {isBlueWin ? "🔵" : isRedWin ? "🔴" : "🤝"}
        </div>

        <span className="text-[11px] font-black uppercase tracking-widest text-primary">
          {t("game.ticTacToe.multiplayer.roundOverTitle")} •{" "}
          {t("game.ticTacToe.multiplayer.roundLabel", { round: state.roundNumber })}
        </span>

        <h2
          id="multiplayer-round-modal-title"
          className="text-2xl sm:text-3xl font-black text-foreground tracking-tight mt-1"
        >
          {winnerName
            ? t("game.ticTacToe.multiplayer.teamWinsRound", { team: winnerName })
            : t("game.ticTacToe.multiplayer.roundDraw")}
        </h2>

        <p className="text-xs text-muted-foreground mt-1.5 max-w-sm mx-auto leading-relaxed">
          {winnerName
            ? t("game.ticTacToe.multiplayer.teamWinsDesc", { team: winnerName })
            : t("game.ticTacToe.multiplayer.roundDrawDesc")}
        </p>

        {/* Updated Scoreboard Box */}
        <div className="my-5 p-4 rounded-2xl bg-surface/90 border border-border grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black uppercase text-sky-400 truncate max-w-[120px]">
              🔵 {state.config.blueTeamName}
            </span>
            <span className="text-3xl font-black text-sky-400 tabular-nums mt-1">
              {state.blueScore}
            </span>
          </div>
          <span className="text-xl font-black text-muted-foreground">—</span>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black uppercase text-rose-400 truncate max-w-[120px]">
              🔴 {state.config.redTeamName}
            </span>
            <span className="text-3xl font-black text-rose-400 tabular-nums mt-1">
              {state.redScore}
            </span>
          </div>
        </div>

        {/* Explicit Next Round & Match Settings Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl bg-surface px-4 text-xs font-black text-foreground border border-border hover:border-primary/50 transition-all cursor-pointer"
          >
            ⚙️ {t("game.ticTacToe.multiplayer.configureMatch")}
          </button>
          <button
            type="button"
            onClick={onNextRound}
            className="w-full sm:flex-1 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-xs sm:text-sm font-black text-primary-foreground shadow-lg shadow-primary/25 hover:brightness-110 transition-all cursor-pointer active:scale-98"
          >
            {t("game.ticTacToe.multiplayer.nextRound")} &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}

