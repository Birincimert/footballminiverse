"use client";

import React, { useState } from "react";
import type { GridCell, TicTacToeMove, TicTacToeStats } from "../domain/types";
import { buildShareEmojiGrid, formatElapsedDuration } from "../domain/rules";
import { PlayerAvatar } from "../../../../components/football";
import { useTranslation } from "@/lib/i18n";

interface GameCompletionModalProps {
  isOpen: boolean;
  stats: TicTacToeStats;
  grid: GridCell[][];
  moveHistory?: TicTacToeMove[];
  elapsedMs?: number;
  onRestart: () => void;
  onSwitchBoard: () => void;
}

export function GameCompletionModal({
  isOpen,
  stats,
  grid,
  moveHistory = [],
  elapsedMs,
  onRestart,
  onSwitchBoard,
}: GameCompletionModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState(false);

  if (!isOpen) return null;

  const scoreValue = typeof stats.score === "number" ? stats.score : stats.score?.totalScore ?? 0;
  const safeAccuracy =
    stats.totalAttempts > 0 && stats.accuracy !== null && !Number.isNaN(stats.accuracy)
      ? stats.accuracy
      : 0;
  const formattedTime = formatElapsedDuration(elapsedMs ?? stats.elapsedMs ?? 0);

  const buildShareMessage = () => {
    const emojiGrid = buildShareEmojiGrid(grid, moveHistory);
    const baseUrl =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://footballminiverse.com";
    const canonicalGameUrl = `${baseUrl}/games/football-tic-tac-toe`;

    return [
      t("game.ticTacToe.completion.shareTitle"),
      "",
      t("game.ticTacToe.completion.shareScore", { score: scoreValue }),
      t("game.ticTacToe.completion.shareAccuracy", { accuracy: safeAccuracy }),
      t("game.ticTacToe.completion.shareCorrectWrong", {
        correct: stats.correctMoves,
        wrong: stats.incorrectMoves,
      }),
      t("game.ticTacToe.completion.shareTime", { time: formattedTime }),
      "",
      emojiGrid,
      "",
      t("game.ticTacToe.completion.shareChallenge"),
      "",
      t("game.ticTacToe.completion.sharePlayWithMe", { url: canonicalGameUrl }),
    ].join("\n");
  };

  const handleShare = async () => {
    const shareText = buildShareMessage();
    setShareError(false);

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
        return;
      }
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ text: shareText });
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
        return;
      }
      setShareError(true);
    } catch (err: unknown) {
      if ((err as Error)?.name === "AbortError") return;
      setShareError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl sm:rounded-3xl border border-primary/50 bg-surface-elevated shadow-2xl shadow-primary/20 p-5 sm:p-7 text-center animate-modal-in max-h-[92vh] overflow-y-auto">
        {/* Celebration Trophy Icon */}
        <div className="mx-auto flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-2xl sm:rounded-3xl bg-primary/15 border border-primary/40 text-primary shadow-xl shadow-primary/20 mb-3 animate-cell-pop">
          <svg className="w-8 h-8 sm:w-9 sm:h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
            />
          </svg>
        </div>

        <span className="text-[11px] font-black uppercase tracking-widest text-primary drop-shadow-xs">
          {t("game.ticTacToe.completion.subtitle")}
        </span>
        <h2
          id="completion-modal-title"
          className="text-2xl sm:text-3xl font-black text-foreground tracking-tight mt-0.5"
        >
          {t("game.ticTacToe.completion.title")}
        </h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
          {t("game.ticTacToe.completion.congratulations")}
        </p>

        {/* Stats Summary Box (No Lines; Shows Final Score, Accuracy, Completion Time, and Correct/Wrong/Total) */}
        <div className="my-4 sm:my-5 p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-surface/90 border border-border/80 shadow-xs flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase">
                {t("game.ticTacToe.completion.finalScore")}
              </span>
              <span className="text-xl sm:text-2xl font-black text-primary tabular-nums mt-0.5">
                {scoreValue}
              </span>
            </div>
            <div className="flex flex-col border-x border-border/80">
              <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase">
                {t("game.ticTacToe.stats.accuracy")}
              </span>
              <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums mt-0.5">
                {safeAccuracy}%
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-extrabold text-muted-foreground uppercase">
                {t("game.ticTacToe.stats.completionTime")}
              </span>
              <span className="text-xl sm:text-2xl font-black text-foreground font-mono tabular-nums mt-0.5">
                {formattedTime}
              </span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-border/60 text-[11px] sm:text-xs font-bold text-muted-foreground tabular-nums">
            {t("game.ticTacToe.stats.summaryLine", {
              accuracy: safeAccuracy,
              correct: stats.correctMoves,
              wrong: stats.incorrectMoves,
              total: stats.totalAttempts,
            })}
          </div>
        </div>

        {/* 3x3 Winning Squad Lineup Grid */}
        <div className="mb-5 text-left">
          <div className="grid grid-cols-3 gap-1.5 p-2 rounded-xl sm:rounded-2xl bg-surface/60 border border-border/70">
            {grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const player = cell.occupiedBy;
                if (!player) return null;
                return (
                  <div
                    key={`winning-${rIdx}-${cIdx}`}
                    className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-surface-elevated border border-primary/30 flex items-center gap-2 overflow-hidden shadow-xs"
                  >
                    <PlayerAvatar
                      playerId={player.id}
                      src={player.avatarUrl}
                      name={player.displayName}
                      initials={player.avatarInitial}
                      size="xs"
                      shape="circle"
                    />
                    <div className="min-w-0">
                      <p className="font-extrabold text-foreground text-[10px] sm:text-xs truncate">
                        {player.displayName}
                      </p>
                      <p className="text-[8px] sm:text-[9px] text-muted-foreground truncate">
                        {player.specificPosition}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="w-full sm:flex-1 inline-flex h-11 items-center justify-center rounded-xl sm:rounded-2xl bg-surface-elevated px-4 text-xs font-black text-foreground border border-border hover:border-primary/50 hover:bg-surface transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-primary active:scale-98"
            >
              {t("game.ticTacToe.actions.restart")}
            </button>
            <button
              type="button"
              onClick={onSwitchBoard}
              className="w-full sm:flex-1 inline-flex h-11 items-center justify-center rounded-xl sm:rounded-2xl bg-primary px-4 text-xs font-black text-primary-foreground shadow-lg shadow-primary/25 hover:brightness-110 active:scale-98 transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-primary"
            >
              {t("game.ticTacToe.actions.playAgain")} &rarr;
            </button>
          </div>

          {/* Share button */}
          <button
            type="button"
            onClick={handleShare}
            className="w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-surface/70 border border-border/80 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-all cursor-pointer active:scale-98"
          >
            {copied ? (
              <span className="text-primary font-black flex items-center gap-1">
                ✓ {t("game.ticTacToe.completion.copiedToClipboard")}
              </span>
            ) : shareError ? (
              <span className="text-danger font-bold flex items-center gap-1">
                ✕ {t("game.ticTacToe.completion.shareFailed")}
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                  />
                </svg>
                {t("game.ticTacToe.actions.shareResult")}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
