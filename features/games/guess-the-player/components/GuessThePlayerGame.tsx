"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { GameDifficulty, GameMode, GameSeed } from "../../core";
import type { GuessThePlayerClientDto } from "../domain/types";
import { GameHeader } from "./GameHeader";
import { PlayerRevealCard } from "./PlayerRevealCard";
import { ClueBoard } from "./ClueBoard";
import { CareerTimelineView } from "./CareerTimelineView";
import { AttemptHistory } from "./AttemptHistory";
import { GuessThePlayerSearchModal, type SearchCandidatePlayer } from "./GuessThePlayerSearchModal";
import { GuessThePlayerCompletionModal } from "./GuessThePlayerCompletionModal";
import { useTranslation } from "@/lib/i18n";

export function GuessThePlayerGame() {
  const { t } = useTranslation();
  const [difficulty, setDifficulty] = useState<GameDifficulty>("medium");
  const [mode, setMode] = useState<GameMode>("single-player");
  const [game, setGame] = useState<GuessThePlayerClientDto | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCompletionOpen, setIsCompletionOpen] = useState(false);
  const [bannerFeedback, setBannerFeedback] = useState<{
    type: "success" | "error" | "info";
    title: string;
    subtitle?: string;
  } | null>(null);

  // Initialize game puzzle
  const loadGame = useCallback(
    async (targetDifficulty: GameDifficulty, targetMode: GameMode, customSeed?: GameSeed) => {
      setIsGenerating(true);
      setBannerFeedback(null);
      setIsCompletionOpen(false);

      try {
        if (targetMode === "daily") {
          const res = await fetch(`/api/games/guess-the-player/daily?difficulty=${targetDifficulty}`);
          if (res.ok) {
            const json = await res.json();
            if (json.success && json.data.game) {
              setGame(json.data.game);
              setIsGenerating(false);
              return;
            }
          }
        }

        // Standard Single-Player Generation
        const genRes = await fetch("/api/games/guess-the-player/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            difficulty: targetDifficulty,
            mode: targetMode,
            seed: customSeed,
          }),
        });

        if (genRes.ok) {
          const json = await genRes.json();
          if (json.success && json.data) {
            setGame(json.data);
            setIsGenerating(false);
            return;
          }
        }
      } catch (err: unknown) {
        console.error("Failed to load Guess the Player puzzle:", err);
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    let ignore = false;
    const init = async () => {
      if (!ignore) {
        await loadGame("medium", "single-player");
      }
    };
    void init();
    return () => {
      ignore = true;
    };
  }, [loadGame]);

  // Handle Difficulty change
  const handleSelectDifficulty = (newDiff: GameDifficulty) => {
    setDifficulty(newDiff);
    void loadGame(newDiff, mode);
  };

  // Handle Mode change
  const handleSelectMode = (newMode: GameMode) => {
    setMode(newMode);
    void loadGame(difficulty, newMode);
  };

  // Handle Guess Submission
  const handleSelectPlayerGuess = async (selected: SearchCandidatePlayer) => {
    if (!game || isSubmitting || game.isCompleted) return;

    setIsSubmitting(true);
    setBannerFeedback(null);

    try {
      const res = await fetch("/api/games/guess-the-player/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: game.sessionId,
          sessionToken: game.sessionToken,
          playerId: selected.id,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to submit guess");
      }

      const json = await res.json();
      if (json.success && json.data) {
        const updatedGame: GuessThePlayerClientDto = json.data.game;
        setGame(updatedGame);

        if (json.data.isVictory) {
          setBannerFeedback({
            type: "success",
            title: t("game.guessThePlayer.feedback.correctTitle"),
            subtitle: t("game.guessThePlayer.feedback.correctSubtitle", {
              player: selected.displayName,
              attempts: updatedGame.currentAttempt,
            }),
          });
          setTimeout(() => setIsCompletionOpen(true), 900);
        } else if (json.data.isGameOver) {
          setBannerFeedback({
            type: "error",
            title: t("game.guessThePlayer.feedback.gameOverTitle"),
            subtitle: t("game.guessThePlayer.feedback.gameOverSubtitle", {
              player: updatedGame.targetPlayer?.displayName || "The Secret Player",
            }),
          });
          setTimeout(() => setIsCompletionOpen(true), 1100);
        } else {
          setBannerFeedback({
            type: "error",
            title: t("game.guessThePlayer.feedback.incorrectTitle"),
            subtitle: t("game.guessThePlayer.feedback.incorrectSubtitle"),
          });
        }
      }
    } catch (err: unknown) {
      console.error("Error submitting guess:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Surrender / Give Up
  const handleGiveUp = async () => {
    if (!game || game.isCompleted) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/games/guess-the-player/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: game.sessionId,
          sessionToken: game.sessionToken,
          playerId: "none",
          isSurrender: true,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data.game) {
          setGame(json.data.game);
          setBannerFeedback({
            type: "info",
            title: t("game.guessThePlayer.feedback.surrenderTitle"),
            subtitle: t("game.guessThePlayer.feedback.surrenderSubtitle", {
              player: json.data.game.targetPlayer?.displayName || "The Secret Player",
            }),
          });
          setIsCompletionOpen(true);
        }
      }
    } catch (err: unknown) {
      console.error("Error surrendering game:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col max-w-5xl mx-auto">
      {/* Game Header Controls */}
      <GameHeader
        difficulty={difficulty}
        mode={mode}
        currentAttempt={game?.currentAttempt || 0}
        maxAttempts={game?.maxAttempts || 5}
        isGameOver={Boolean(game?.isCompleted)}
        score={game?.stats?.score?.totalScore || 0}
        onSelectDifficulty={handleSelectDifficulty}
        onSelectMode={handleSelectMode}
        onNewGame={() => loadGame(difficulty, mode)}
        onGiveUp={handleGiveUp}
      />

      {/* Loading Skeleton */}
      {isGenerating && (
        <div className="flex flex-col items-center justify-center p-12 rounded-xl border border-border bg-surface/50 text-center space-y-4">
          <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse">
            {t("game.guessThePlayer.statusGenerating")}
          </p>
        </div>
      )}

      {/* Active Game Interface */}
      {!isGenerating && game && (
        <>
          {/* Feedback Banner */}
          {bannerFeedback && (
            <div
              className={`mb-3 sm:mb-4 p-3 rounded-xl border flex items-center justify-between gap-3 animate-modal-in ${
                bannerFeedback.type === "success"
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : bannerFeedback.type === "error"
                  ? "bg-danger/15 border-danger/40 text-danger"
                  : "bg-surface-elevated border-border text-foreground"
              }`}
            >
              <div>
                <h4 className="text-xs sm:text-sm font-bold">{bannerFeedback.title}</h4>
                {bannerFeedback.subtitle && (
                  <p className="text-[11px] opacity-90 mt-0.5">{bannerFeedback.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setBannerFeedback(null)}
                className="text-xs p-1 rounded-md hover:bg-surface/40"
              >
                ✕
              </button>
            </div>
          )}

          {/* 1. Center Mystery Player / Revealed Player Card */}
          <div className="mb-3 sm:mb-4">
            <PlayerRevealCard
              isRevealed={Boolean(game.isCompleted)}
              isVictory={Boolean(game.isVictory)}
              targetPlayer={game.targetPlayer}
              currentAttempt={game.currentAttempt}
              maxAttempts={game.maxAttempts}
            />
          </div>

          {/* 2. Compact Clue Board */}
          <ClueBoard clues={game.unlockedClues} />

          {/* 3. Interactive Guess Search Button / Completion Bar */}
          {!game.isCompleted ? (
            <div className="mb-3 sm:mb-4">
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                disabled={isSubmitting}
                className="w-full h-12 sm:h-13 rounded-xl border-2 border-primary/40 bg-surface-elevated hover:bg-surface-overlay hover:border-primary px-4 sm:px-6 flex items-center justify-between text-foreground shadow-md hover:shadow-primary/10 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary group-hover:scale-110 transition-transform text-sm">
                    🔍
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-muted-foreground group-hover:text-foreground transition-colors">
                    {t("game.guessThePlayer.openSearch")}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground shadow-xs group-hover:brightness-110">
                  <span>{t("game.guessThePlayer.makeGuess")}</span>
                  <span>→</span>
                </span>
              </button>
            </div>
          ) : (
            <div className="mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-primary/30 bg-primary/10">
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-foreground">
                  {game.isVictory
                    ? t("game.guessThePlayer.completion.victoryTitle")
                    : t("game.guessThePlayer.completion.defeatTitle")}
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {t("game.guessThePlayer.attemptsUsed", {
                    current: game.currentAttempt,
                    max: game.maxAttempts,
                  })}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCompletionOpen(true)}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-surface px-3 text-xs font-bold text-foreground hover:bg-surface-overlay transition-colors"
                >
                  {t("game.guessThePlayer.clues.title")}
                </button>
                <button
                  type="button"
                  onClick={() => loadGame(difficulty, mode)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground shadow-xs hover:brightness-110"
                >
                  <span>🔄</span>
                  <span>{t("game.guessThePlayer.playAgain")}</span>
                </button>
              </div>
            </div>
          )}

          {/* 4. Progressive Career Path Timeline */}
          <CareerTimelineView
            careerPath={game.careerPath}
            isGameOver={game.isCompleted}
          />

          {/* 5. Guess Attempt History with Proximity Badges */}
          <AttemptHistory attempts={game.attempts} />

          {/* Search Modal */}
          <GuessThePlayerSearchModal
            isOpen={isSearchOpen}
            onSelectPlayer={handleSelectPlayerGuess}
            onClose={() => setIsSearchOpen(false)}
          />

          {/* Completion Modal */}
          <GuessThePlayerCompletionModal
            isOpen={isCompletionOpen}
            isVictory={Boolean(game.isVictory)}
            targetPlayer={game.targetPlayer}
            stats={game.stats}
            onPlayAgain={() => loadGame(difficulty, mode)}
            onClose={() => setIsCompletionOpen(false)}
          />
        </>
      )}
    </div>
  );
}
