"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { GameDifficulty, GameMode, GameSeed } from "../../core";
import type {
  CandidatePlayerDto,
  TicTacToeBoard,
  TicTacToeSession,
  TicTacToeValidationCode,
} from "../domain/types";
import { TicTacToeGenerator } from "../application/tic-tac-toe-generator";
import { TicTacToeValidator } from "../application/tic-tac-toe-validator";
import { TicTacToeService } from "../application/tic-tac-toe-service";
import { GameHeader } from "./GameHeader";
import { GameStats } from "./GameStats";
import { TicTacToeBoard as TicTacToeBoardView } from "./TicTacToeBoard";
import { PlayerSearchModal } from "./PlayerSearchModal";
import { GameCompletionModal } from "./GameCompletionModal";
import { useTranslation } from "@/lib/i18n";

const fallbackGenerator = new TicTacToeGenerator();
const fallbackValidator = new TicTacToeValidator();
const fallbackService = new TicTacToeService(fallbackGenerator, fallbackValidator);

/**
 * Maps semantic validation error codes to localized strings
 */
function resolveValidationMessage(
  code: TicTacToeValidationCode | string | undefined,
  params: Record<string, string | number> | undefined,
  fallbackMessage: string | undefined,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  if (!code) return fallbackMessage || "";

  const codeMap: Record<string, string> = {
    MOVE_VALID: "game.ticTacToe.validation.moveValid",
    PLAYER_NOT_SELECTED: "game.ticTacToe.validation.playerNotSelected",
    PLAYER_NOT_FOUND: "game.ticTacToe.validation.playerNotFound",
    PLAYER_NOT_AT_CLUB: "game.ticTacToe.validation.playerNotAtClub",
    PLAYER_NOT_NATIONALITY: "game.ticTacToe.validation.playerNotNationality",
    PLAYER_NOT_IN_COMPETITION: "game.ticTacToe.validation.playerNotInCompetition",
    PLAYER_NOT_WON_COMPETITION: "game.ticTacToe.validation.playerNotWonCompetition",
    PLAYER_NOT_TROPHY: "game.ticTacToe.validation.playerNotTrophy",
    CELL_ALREADY_OCCUPIED: "game.ticTacToe.validation.cellAlreadyOccupied",
    DUPLICATE_PLAYER: "game.ticTacToe.validation.duplicatePlayer",
    INVALID_COORDINATES: "game.ticTacToe.validation.invalidCoordinates",
    CELL_NOT_FOUND: "game.ticTacToe.validation.cellNotFound",
  };

  const key = codeMap[code];
  if (key) {
    return t(key, params);
  }
  return fallbackMessage || code;
}

export function TicTacToeGame() {
  const { t } = useTranslation();
  const [difficulty, setDifficulty] = useState<GameDifficulty>("medium");
  const [mode, setMode] = useState<GameMode>("single-player");
  const [session, setSession] = useState<TicTacToeSession | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCellCoords, setSelectedCellCoords] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<number>(0);

  // Initialize board for mode and difficulty via authoritative server endpoints
  const loadBoard = useCallback(
    async (targetDifficulty: GameDifficulty, targetMode: GameMode, customSeed?: GameSeed) => {
      setIsGenerating(true);
      setFeedback(null);
      setHintMessage(null);
      setHintLevel(0);
      setSelectedCellCoords(null);

      try {
        if (targetMode === "daily") {
          const res = await fetch(`/api/games/tic-tac-toe/daily?difficulty=${targetDifficulty}`);
          if (res.ok) {
            const json = await res.json();
            if (json.success && json.data.board) {
              const newSession = await fallbackService.createSession({
                difficulty: targetDifficulty,
                seed: json.data.seed,
                mode: "daily",
                board: json.data.board,
              });
              setSession(newSession);
              setIsGenerating(false);
              return;
            }
          }
        }

        // Server-side authoritative generation with full DB candidate validation
        const genRes = await fetch("/api/games/tic-tac-toe/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            seed: customSeed,
            difficulty: targetDifficulty,
            mode: targetMode,
          }),
        });

        if (genRes.ok) {
          const genJson = await genRes.json();
          const board: TicTacToeBoard | undefined =
            genJson.data?.board || genJson.data?.question?.content;
          if (genJson.success && board) {
            const newSession = await fallbackService.createSession({
              difficulty: targetDifficulty,
              seed: genJson.data.seed,
              mode: targetMode,
              board,
            });
            setSession(newSession);
            setIsGenerating(false);
            return;
          }
        }

        // Fallback client generation if server unreachable
        const newSeed = customSeed || `seed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const generated = await fallbackGenerator.generate({
          seed: newSeed,
          difficulty: targetDifficulty,
          mode: targetMode,
        });

        const newSession = await fallbackService.createSession({
          difficulty: targetDifficulty,
          seed: newSeed,
          mode: targetMode,
          board: generated.content,
        });
        setSession(newSession);
      } catch (err: unknown) {
        console.error("Failed to load board:", err);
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
        await loadBoard("medium", "single-player");
      }
    };
    init();
    return () => {
      ignore = true;
    };
  }, [loadBoard]);

  // Mode Switch
  const handleSwitchMode = (newMode: GameMode) => {
    setMode(newMode);
    loadBoard(difficulty, newMode);
  };

  // Difficulty Switch
  const handleChangeDifficulty = (newDifficulty: GameDifficulty) => {
    setDifficulty(newDifficulty);
    loadBoard(newDifficulty, mode);
  };

  // Generate New Board
  const handleGenerateNewBoard = () => {
    loadBoard(difficulty, mode);
  };

  // Restart / Reset Current Board
  const handleRestart = async () => {
    if (!session) return;
    const resetSession = await fallbackService.createSession({
      difficulty: session.difficulty,
      seed: session.seed,
      mode: session.mode,
      board: {
        ...session.board,
        grid: session.board.grid.map((r) =>
          r.map((cell) => ({
            ...cell,
            occupiedBy: null,
            status: "EMPTY" as const,
          }))
        ),
      },
    });
    setSession(resetSession);
    setSelectedCellCoords(null);
    setHintMessage(null);
    setHintLevel(0);
    setFeedback({
      type: "info",
      message: t("game.ticTacToe.validation.boardReset"),
    });
  };

  // Cell Selection Handler
  const handleSelectCell = (row: number, col: number) => {
    if (!session) return;
    const targetCell = session.board.grid[row][col];
    if (targetCell.occupiedBy !== null) {
      setFeedback({
        type: "info",
        message: t("game.ticTacToe.validation.cellAlreadyOccupied", {
          player: targetCell.occupiedBy.displayName,
        }),
      });
      return;
    }
    setSelectedCellCoords({ row, col });
    setFeedback(null);
    setHintMessage(null);
    setHintLevel(0);
  };

  // Player Selection from Search Modal (Authoritative Server Validation)
  const handleSelectPlayer = async (player: CandidatePlayerDto) => {
    if (!selectedCellCoords || !session) return;

    const { row, col } = selectedCellCoords;

    try {
      const apiRes = await fetch("/api/games/tic-tac-toe/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: session.board.id,
          row,
          col,
          player,
          currentGrid: session.board.grid,
          currentStats: session.stats,
        }),
      });

      if (apiRes.ok) {
        const resJson = await apiRes.json();
        if (resJson.success && resJson.data) {
          const validation = resJson.data;

          if (validation.isValid && validation.updatedGrid && validation.updatedStats) {
            setSession((prev) =>
              prev
                ? {
                    ...prev,
                    board: {
                      ...prev.board,
                      grid: validation.updatedGrid!,
                    },
                    stats: validation.updatedStats!,
                    status: validation.isGameOver ? "COMPLETED" : "RUNNING",
                    completedAt: validation.isGameOver ? Date.now() : undefined,
                  }
                : null
            );
            setSelectedCellCoords(null);
            const localizedMessage = resolveValidationMessage(
              validation.code || "MOVE_VALID",
              validation.params || { player: player.displayName },
              validation.message,
              t
            );
            setFeedback({
              type: "success",
              message: localizedMessage,
            });
            return;
          } else {
            // Invalid move
            if (validation.updatedStats) {
              setSession((prev) =>
                prev ? { ...prev, stats: validation.updatedStats! } : null
              );
            }
            setSelectedCellCoords(null);
            const localizedMessage = resolveValidationMessage(
              validation.code,
              validation.params || { player: player.displayName },
              validation.message,
              t
            );
            setFeedback({
              type: "error",
              message: localizedMessage,
            });
            return;
          }
        }
      }
    } catch {
      // Fallback to client service
    }

    const result = await fallbackService.submitMove(session, row, col, player);
    setSession(result.session);
    setSelectedCellCoords(null);

    let code: TicTacToeValidationCode = result.isSuccess ? "MOVE_VALID" : "PLAYER_NOT_AT_CLUB";
    let params: Record<string, string | number> = { player: player.displayName };

    if (!result.isSuccess && session?.board?.grid?.[row]?.[col]) {
      const targetCell = session.board.grid[row][col];
      if (targetCell.rowCriterion.type === "COMPETITION" || targetCell.colCriterion.type === "COMPETITION") {
        const compCrit = targetCell.rowCriterion.type === "COMPETITION" ? targetCell.rowCriterion : targetCell.colCriterion;
        code = "PLAYER_NOT_IN_COMPETITION";
        params = { player: player.displayName, competition: compCrit.label };
      } else if (targetCell.rowCriterion.type === "NATIONALITY" || targetCell.colCriterion.type === "NATIONALITY") {
        const natCrit = targetCell.rowCriterion.type === "NATIONALITY" ? targetCell.rowCriterion : targetCell.colCriterion;
        code = "PLAYER_NOT_NATIONALITY";
        params = { player: player.displayName, nationality: natCrit.label };
      } else {
        const clubCrit = targetCell.rowCriterion.type === "CLUB" ? targetCell.rowCriterion : targetCell.colCriterion;
        code = "PLAYER_NOT_AT_CLUB";
        params = { player: player.displayName, club: clubCrit.label };
      }
    }

    const localizedMessage = resolveValidationMessage(code, params, result.message, t);
    setFeedback({
      type: result.isSuccess ? "success" : "error",
      message: localizedMessage,
    });
  };

  // Request progressive hint for selected cell
  const handleRequestHint = async () => {
    if (!selectedCellCoords || !session) return;
    const { row, col } = selectedCellCoords;
    const targetCell = session.board.grid[row][col];
    const nextLevel = Math.min(hintLevel + 1, 3);

    try {
      const res = await fetch("/api/games/tic-tac-toe/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cell: targetCell, level: nextLevel }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data?.data?.clue) {
          setHintMessage(data.data.data.clue);
          setHintLevel(nextLevel);

          // Update session hintsUsed count
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  hintsUsed: prev.hintsUsed + 1,
                }
              : null
          );
          return;
        }
      }
    } catch {
      // Fallback
    }

    setHintMessage(
      t("game.ticTacToe.clue.fallback", {
        row: targetCell.rowCriterion.label,
        col: targetCell.colCriterion.label,
      })
    );
    setHintLevel(nextLevel);
  };

  if (isGenerating && !session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-300">
          {t("game.ticTacToe.generatingBoard")}
        </p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const selectedCell =
    selectedCellCoords !== null
      ? session.board.grid[selectedCellCoords.row][selectedCellCoords.col]
      : null;

  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto px-2 sm:px-4 py-4 sm:py-6 select-none">
      {/* 1. Header & Controls */}
      <GameHeader
        title={session.board.title}
        description={session.board.description}
        difficulty={session.difficulty}
        mode={session.mode}
        onChangeDifficulty={handleChangeDifficulty}
        onSwitchMode={handleSwitchMode}
        onGenerateNewBoard={handleGenerateNewBoard}
        onRestart={handleRestart}
        isGenerating={isGenerating}
      />

      {/* 2. Stats & Streak Bar */}
      <GameStats stats={session.stats} />

      {/* 3. Feedback Banner */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`w-full max-w-2xl px-4 py-2.5 rounded-xl sm:rounded-2xl mb-3 text-center font-bold text-xs sm:text-sm border backdrop-blur-md transition-all duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-lg shadow-emerald-950/40 animate-cell-pop"
              : feedback.type === "error"
              ? "bg-rose-950/80 border-rose-500/50 text-rose-300 shadow-lg shadow-rose-950/40 animate-shake-x"
              : "bg-cyan-950/80 border-cyan-500/50 text-cyan-300 shadow-lg shadow-cyan-950/40 animate-cell-pop"
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <span>
              {feedback.type === "success" ? "⚽" : feedback.type === "error" ? "❌" : "ℹ️"}
            </span>
            <span>{feedback.message}</span>
          </div>
        </div>
      )}

      {/* 4. Active Hint Display */}
      {hintMessage && (
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-2xl px-4 py-2.5 rounded-xl sm:rounded-2xl mb-3 bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-md animate-cell-pop"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base sm:text-lg shrink-0">💡</span>
            <span className="truncate">
              <strong className="text-amber-400 font-black">
                {t("game.ticTacToe.clue.title", { level: hintLevel })}
              </strong>{" "}
              {hintMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setHintMessage(null)}
            className="text-xs text-amber-400 hover:text-amber-200 px-2.5 py-1 rounded-lg bg-amber-900/50 font-bold shrink-0 cursor-pointer"
          >
            {t("game.ticTacToe.actions.dismiss")}
          </button>
        </div>
      )}

      {/* 5. Main 3x3 Tic-Tac-Toe Board */}
      <div className="w-full relative my-2">
        <TicTacToeBoardView
          board={session.board}
          grid={session.board.grid}
          selectedCellCoords={selectedCellCoords}
          onSelectCell={handleSelectCell}
        />
      </div>

      {/* 6. Context Action Bar (Hint button when cell is selected) */}
      {selectedCellCoords && (
        <div className="flex items-center gap-2.5 mt-3 animate-cell-pop">
          <button
            type="button"
            onClick={handleRequestHint}
            className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <span>
              💡{" "}
              {t("game.ticTacToe.actions.requestClue", {
                remaining: 3 - hintLevel,
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedCellCoords(null)}
            className="px-3.5 py-2 rounded-xl bg-surface-elevated hover:bg-surface-overlay text-muted-foreground hover:text-foreground text-xs font-bold transition-all cursor-pointer active:scale-95"
          >
            {t("game.ticTacToe.actions.cancelSelection")}
          </button>
        </div>
      )}

      {/* 7. Instructions */}
      <div className="mt-6 text-center text-xs text-muted-foreground/80 max-w-md leading-relaxed px-2">
        <p>{t("game.ticTacToe.instructions")}</p>
      </div>

      {/* 8. Search Modal */}
      {selectedCellCoords && selectedCell && (
        <PlayerSearchModal
          isOpen={true}
          rowCriterion={selectedCell.rowCriterion}
          colCriterion={selectedCell.colCriterion}
          onSelectPlayer={handleSelectPlayer}
          onClose={() => setSelectedCellCoords(null)}
        />
      )}

      {/* 9. Completion Modal */}
      {session.status === "COMPLETED" && (
        <GameCompletionModal
          isOpen={true}
          stats={session.stats}
          grid={session.board.grid}
          onSwitchBoard={handleGenerateNewBoard}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
