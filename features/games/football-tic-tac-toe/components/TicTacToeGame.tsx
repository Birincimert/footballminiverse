"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { GameDifficulty, GameMode, GameSeed } from "../../core";
import { DIFFICULTY_CONFIGS } from "../../core";
import type {
  CandidatePlayerDto,
  TicTacToeBoard,
  TicTacToeSession,
} from "../domain/types";
import { TicTacToeGenerator } from "../application/tic-tac-toe-generator";
import { TicTacToeValidator } from "../application/tic-tac-toe-validator";
import { TicTacToeService } from "../application/tic-tac-toe-service";
import { GameHeader } from "./GameHeader";
import { GameStats } from "./GameStats";
import { TicTacToeBoard as TicTacToeBoardView } from "./TicTacToeBoard";
import { PlayerSearchModal } from "./PlayerSearchModal";
import { GameCompletionModal } from "./GameCompletionModal";

const fallbackGenerator = new TicTacToeGenerator();
const fallbackValidator = new TicTacToeValidator();
const fallbackService = new TicTacToeService(fallbackGenerator, fallbackValidator);

export function TicTacToeGame() {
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
          if (genJson.success && genJson.data.question?.content) {
            const board: TicTacToeBoard = genJson.data.question.content;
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
    loadBoard(difficulty, mode);
  }, []);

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
      message: "Board reset. Pick a cell to start playing!",
    });
  };

  // Cell Selection Handler
  const handleSelectCell = (row: number, col: number) => {
    if (!session) return;
    const targetCell = session.board.grid[row][col];
    if (targetCell.occupiedBy !== null) {
      setFeedback({
        type: "info",
        message: `Cell is already claimed by ${targetCell.occupiedBy.displayName}.`,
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
            setFeedback({
              type: "success",
              message: validation.message || `Great knowledge! ${player.displayName} fits perfectly!`,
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
            setFeedback({
              type: "error",
              message: validation.message || "Player does not satisfy cell criteria.",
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
    setFeedback({
      type: result.isSuccess ? "success" : "error",
      message: result.message,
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

    setHintMessage(`Clue: Focus on players who played for ${targetCell.rowCriterion.label} and meet ${targetCell.colCriterion.label}.`);
    setHintLevel(nextLevel);
  };

  if (isGenerating && !session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-300">
          Generating deterministic solvable board from football dataset...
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
    <div className="flex flex-col items-center w-full max-w-5xl mx-auto px-4 py-8 select-none">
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
          className={`w-full max-w-2xl px-4 py-3 rounded-xl mb-4 text-center font-medium text-sm border backdrop-blur-md transition-all duration-300 ${
            feedback.type === "success"
              ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-lg shadow-emerald-950/40"
              : feedback.type === "error"
              ? "bg-rose-950/80 border-rose-500/50 text-rose-300 shadow-lg shadow-rose-950/40"
              : "bg-cyan-950/80 border-cyan-500/50 text-cyan-300 shadow-lg shadow-cyan-950/40"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* 4. Active Hint Display */}
      {hintMessage && (
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-2xl px-4 py-2.5 rounded-xl mb-4 bg-amber-950/60 border border-amber-500/40 text-amber-200 text-sm flex items-center justify-between gap-3 shadow-md"
        >
          <div className="flex items-center gap-2">
            <span className="text-lg">💡</span>
            <span>
              <strong className="text-amber-400">Hint L{hintLevel}:</strong> {hintMessage}
            </span>
          </div>
          <button
            onClick={() => setHintMessage(null)}
            className="text-xs text-amber-400 hover:text-amber-200 px-2 py-1 rounded bg-amber-900/40"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5. Main 3x3 Tic-Tac-Toe Board */}
      <div className="relative my-4">
        <TicTacToeBoardView
          board={session.board}
          grid={session.board.grid}
          selectedCellCoords={selectedCellCoords}
          onSelectCell={handleSelectCell}
        />
      </div>

      {/* 6. Context Action Bar (Hint button when cell is selected) */}
      {selectedCellCoords && (
        <div className="flex items-center gap-3 mt-4 animate-fade-in">
          <button
            onClick={handleRequestHint}
            className="px-4 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <span>💡 Request Hint ({3 - hintLevel} left)</span>
          </button>
          <button
            onClick={() => setSelectedCellCoords(null)}
            className="px-3 py-2 rounded-lg bg-slate-800/60 hover:bg-slate-700/60 text-slate-400 text-xs font-medium transition-all cursor-pointer"
          >
            Cancel Selection
          </button>
        </div>
      )}

      {/* 7. Instructions */}
      <div className="mt-8 text-center text-xs text-slate-400 max-w-md leading-relaxed">
        <p>
          Click any cell to search for a player who played for <strong>both</strong> intersected
          teams/criteria. Try to score 3-in-a-row lines!
        </p>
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
