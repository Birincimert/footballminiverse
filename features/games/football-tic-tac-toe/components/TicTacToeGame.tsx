"use client";

import React, { useState } from "react";
import type { Player, TicTacToeSession } from "../domain/types";
import {
  createInitialSession,
  submitPlayerMove,
  restartSession,
} from "../application/tic-tac-toe-service";
import { DEFAULT_BOARD_PRESETS } from "../infrastructure/dataset";
import { GameHeader } from "./GameHeader";
import { GameStats } from "./GameStats";
import { TicTacToeBoard } from "./TicTacToeBoard";
import { PlayerSearchModal } from "./PlayerSearchModal";
import { GameCompletionModal } from "./GameCompletionModal";

export function TicTacToeGame() {
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [session, setSession] = useState<TicTacToeSession>(() =>
    createInitialSession(0)
  );
  const [selectedCellCoords, setSelectedCellCoords] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // Cell Selection Handler
  const handleSelectCell = (row: number, col: number) => {
    const targetCell = session.grid[row][col];
    if (targetCell.occupiedBy !== null) {
      setFeedback({
        type: "info",
        message: `Cell is already claimed by ${targetCell.occupiedBy.displayName}.`,
      });
      return;
    }
    setSelectedCellCoords({ row, col });
    setFeedback(null);
  };

  // Player Selection Handler from Search Modal
  const handleSelectPlayer = (player: Player) => {
    if (!selectedCellCoords) return;

    const { row, col } = selectedCellCoords;
    const result = submitPlayerMove(session, row, col, player);

    setSession(result.session);
    setSelectedCellCoords(null);

    setFeedback({
      type: result.isSuccess ? "success" : "error",
      message: result.message,
    });
  };

  // Restart Handler
  const handleRestart = () => {
    const newSession = restartSession(activePresetIndex);
    setSession(newSession);
    setSelectedCellCoords(null);
    setFeedback({
      type: "info",
      message: "Board reset. Start fresh by picking any cell!",
    });
  };

  // Switch to Next Preset Board
  const handleSwitchBoard = () => {
    const nextIndex = (activePresetIndex + 1) % DEFAULT_BOARD_PRESETS.length;
    setActivePresetIndex(nextIndex);
    const newSession = restartSession(nextIndex);
    setSession(newSession);
    setSelectedCellCoords(null);
    setFeedback({
      type: "info",
      message: `Loaded board preset: ${DEFAULT_BOARD_PRESETS[nextIndex].title}`,
    });
  };

  // Selected cell criteria for modal
  const selectedCell = selectedCellCoords
    ? session.grid[selectedCellCoords.row][selectedCellCoords.col]
    : null;

  return (
    <div className="space-y-6">
      {/* Game Header */}
      <GameHeader
        title={session.boardConfig.title}
        description={session.boardConfig.description}
        onRestart={handleRestart}
        onSwitchBoard={handleSwitchBoard}
        activePresetIndex={activePresetIndex}
        totalPresets={DEFAULT_BOARD_PRESETS.length}
      />

      {/* Game Progress Statistics */}
      <GameStats stats={session.stats} />

      {/* Dynamic Feedback Banner */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center justify-between p-3.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all animate-in fade-in slide-in-from-top-1 ${
            feedback.type === "success"
              ? "bg-success/10 border-success/30 text-success"
              : feedback.type === "error"
              ? "bg-danger/10 border-danger/30 text-danger"
              : "bg-surface-elevated border-border text-foreground"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : feedback.type === "error" ? (
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 shrink-0 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-md opacity-70 hover:opacity-100 hover:bg-black/10 transition-opacity"
            aria-label="Dismiss message"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Main 3x3 Tic-Tac-Toe Board */}
      <div className="py-2">
        <TicTacToeBoard
          boardConfig={session.boardConfig}
          grid={session.grid}
          selectedCellCoords={selectedCellCoords}
          onSelectCell={handleSelectCell}
        />
      </div>

      {/* How to Play / Rules Guide */}
      <div className="rounded-2xl border border-border/80 bg-surface/40 p-5 sm:p-6 mt-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-primary mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          How to Play Football Tic-Tac-Toe
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-muted-foreground leading-relaxed">
          <div className="p-3 rounded-xl bg-surface border border-border">
            <p className="font-semibold text-foreground mb-1">1. Select Any Cell</p>
            Each cell represents an intersection of one row condition and one column condition.
          </div>
          <div className="p-3 rounded-xl bg-surface border border-border">
            <p className="font-semibold text-foreground mb-1">2. Match Both Criteria</p>
            Choose a player who satisfies BOTH criteria (e.g. played for Real Madrid AND represents Brazil).
          </div>
          <div className="p-3 rounded-xl bg-surface border border-border">
            <p className="font-semibold text-foreground mb-1">3. Maximize Your Score</p>
            Fill all 9 cells with high accuracy. Complete 3-in-a-row lines for extra bonus points.
          </div>
        </div>
      </div>

      {/* Player Search Modal */}
      {selectedCell && (
        <PlayerSearchModal
          isOpen={true}
          rowCriterion={selectedCell.rowCriterion}
          colCriterion={selectedCell.colCriterion}
          onSelectPlayer={handleSelectPlayer}
          onClose={() => setSelectedCellCoords(null)}
        />
      )}

      {/* Completion Modal */}
      <GameCompletionModal
        isOpen={session.status === "COMPLETED"}
        stats={session.stats}
        grid={session.grid}
        onRestart={handleRestart}
        onSwitchBoard={handleSwitchBoard}
      />
    </div>
  );
}
