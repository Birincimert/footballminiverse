"use client";

import React, { useState } from "react";
import type { GuessTargetPlayerDto, GuessThePlayerStats } from "../domain/types";
import { ClubCrest, PlayerAvatar } from "@/components/football";
import { useTranslation } from "@/lib/i18n";

interface GuessThePlayerCompletionModalProps {
  isOpen: boolean;
  isVictory: boolean;
  targetPlayer?: GuessTargetPlayerDto;
  stats?: GuessThePlayerStats;
  onPlayAgain: () => void;
  onClose: () => void;
}

export function GuessThePlayerCompletionModal({
  isOpen,
  isVictory,
  targetPlayer,
  stats,
  onPlayAgain,
  onClose,
}: GuessThePlayerCompletionModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!isOpen || !targetPlayer) return null;

  const score = stats?.score;
  const attemptsUsed = stats?.attemptsUsed || 0;
  const maxAttempts = stats?.maxAttempts || 5;

  const handleShare = async () => {
    const shareText = t("game.guessThePlayer.completion.shareText", {
      attempts: attemptsUsed,
      max: maxAttempts,
      score: score?.totalScore || 0,
      url: typeof window !== "undefined" ? window.location.href : "https://footballminiverse.com",
    });

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-title"
    >
      <div className="relative flex flex-col w-full max-w-lg max-h-[90vh] rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden animate-modal-in">
        {/* Header / Banner */}
        <div
          className={`p-6 text-center border-b ${
            isVictory
              ? "bg-gradient-to-b from-emerald-500/20 to-surface-elevated border-emerald-500/30"
              : "bg-gradient-to-b from-danger/20 to-surface-elevated border-danger/30"
          }`}
        >
          <div className="text-4xl mb-2">{isVictory ? "🏆" : "⚽"}</div>
          <h2
            id="completion-title"
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground"
          >
            {isVictory
              ? t("game.guessThePlayer.completion.victoryTitle")
              : t("game.guessThePlayer.completion.defeatTitle")}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {isVictory
              ? t("game.guessThePlayer.completion.solvedSubtitle")
              : t("game.guessThePlayer.completion.unsolvedSubtitle")}
          </p>
        </div>

        {/* Body: Player Card & Career Summary */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Target Player Spotlight */}
          <div
            className={`flex items-center gap-4 p-4 rounded-2xl border ${
              isVictory
                ? "bg-emerald-500/10 border-emerald-500/40 animate-victory-glow"
                : "bg-surface-elevated border-border"
            }`}
          >
            <PlayerAvatar
              playerId={targetPlayer.id}
              name={targetPlayer.displayName}
              src={targetPlayer.avatarUrl}
              size="lg"
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-full border-2 border-primary/50 shadow-md shrink-0"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-extrabold text-foreground truncate">
                  {targetPlayer.displayName}
                </span>
                <span className="text-base" title={targetPlayer.nationality.name}>
                  {targetPlayer.nationality.flagEmoji}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                {targetPlayer.positionCategory}
                {targetPlayer.specificPosition && targetPlayer.specificPosition !== targetPlayer.positionCategory
                  ? ` · ${targetPlayer.specificPosition}`
                  : ""}
                {targetPlayer.birthYear ? ` · Born ${targetPlayer.birthYear}` : ""}
              </p>
              {targetPlayer.currentClubName && (
                <p className="text-xs text-primary font-semibold mt-1">
                  ● {targetPlayer.currentClubName}
                </p>
              )}
            </div>
          </div>

          {/* Career Path Timeline Recap */}
          {targetPlayer.careerTimeline && targetPlayer.careerTimeline.length > 0 && (
            <div className="rounded-xl border border-border/80 bg-surface-elevated p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <span>🗺️</span>
                <span>{t("game.guessThePlayer.career.title")}</span>
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                {targetPlayer.careerTimeline.map((step, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-border text-xs font-medium text-foreground"
                  >
                    <ClubCrest
                      clubId={step.clubId}
                      name={step.clubName}
                      size="xs"
                      className="h-4 w-4 object-contain"
                    />
                    <span>{step.clubShortName || step.clubName}</span>
                    <span className="text-[10px] text-muted-foreground">({step.startYear})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Honors Summary */}
          {targetPlayer.honorsSummary && targetPlayer.honorsSummary.length > 0 && (
            <div className="rounded-xl border border-border/80 bg-surface-elevated p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <span>🏆</span>
                <span>{t("game.guessThePlayer.clues.honors")}</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {targetPlayer.honorsSummary.map((honor, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning/10 text-warning border border-warning/30 text-xs font-semibold"
                  >
                    <span>🏆</span>
                    <span>{honor}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Score Breakdown (if solved) */}
          {isVictory && score && (
            <div className="rounded-xl border border-border/80 bg-surface-elevated p-3.5 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                {t("game.guessThePlayer.completion.finalScore")}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-lg bg-surface border border-border">
                  <span className="text-[10px] text-muted-foreground block">Base</span>
                  <span className="text-xs font-bold text-foreground">+{score.baseScore}</span>
                </div>
                <div className="p-2 rounded-lg bg-surface border border-border">
                  <span className="text-[10px] text-muted-foreground block">Accuracy</span>
                  <span className="text-xs font-bold text-emerald-400">+{score.accuracyBonus}</span>
                </div>
                <div className="p-2 rounded-lg bg-surface border border-border">
                  <span className="text-[10px] text-muted-foreground block">Speed</span>
                  <span className="text-xs font-bold text-emerald-400">+{score.speedBonus}</span>
                </div>
                <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-400 block font-bold">Total</span>
                  <span className="text-sm font-extrabold text-emerald-400">{score.totalScore}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-border bg-surface-elevated">
          <button
            type="button"
            onClick={handleShare}
            className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-bold text-foreground hover:bg-surface-overlay transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>{copied ? "✓" : "🔗"}</span>
            <span>
              {copied
                ? t("game.guessThePlayer.completion.copiedToClipboard")
                : t("game.guessThePlayer.shareResult")}
            </span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none inline-flex h-11 items-center justify-center rounded-xl border border-border px-4 text-xs font-medium text-muted-foreground hover:bg-surface-overlay hover:text-foreground transition-colors"
            >
              {t("game.guessThePlayer.clues.title")}
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="flex-1 sm:flex-none inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-xs font-bold text-primary-foreground shadow-md hover:brightness-110 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>🔄</span>
              <span>{t("game.guessThePlayer.playAgain")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
