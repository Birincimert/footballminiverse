"use client";

import React from "react";
import type { GridCell, TicTacToeBoard } from "../domain/types";
import { GridCellView } from "./GridCellView";

interface TicTacToeBoardProps {
  board: TicTacToeBoard;
  grid: GridCell[][];
  selectedCellCoords: { row: number; col: number } | null;
  onSelectCell: (row: number, col: number) => void;
}

export function TicTacToeBoard({
  board,
  grid,
  selectedCellCoords,
  onSelectCell,
}: TicTacToeBoardProps) {
  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* 4x4 Grid Container: Top-Left Empty Corner + 3 Column Headers + 3 Rows (Left Header + 3 Cells) */}
      <div className="grid grid-cols-[76px_1fr_1fr_1fr] sm:grid-cols-[124px_1fr_1fr_1fr] gap-2 sm:gap-3 items-stretch">
        {/* Top-Left Empty / Logo Corner */}
        <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-surface/30 border border-border/40 text-muted-foreground/60">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
          </svg>
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground/70 mt-1 hidden sm:inline-block">
            {board.difficulty}
          </span>
        </div>

        {/* Top Column Headers */}
        {board.colCriteria.map((colCriterion) => (
          <div
            key={colCriterion.id}
            className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl bg-surface border border-border text-center shadow-xs"
          >
            {colCriterion.badgeIcon && (
              <span className="text-sm sm:text-base mb-0.5">{colCriterion.badgeIcon}</span>
            )}
            <span className="text-xs sm:text-sm font-extrabold text-foreground tracking-tight line-clamp-1">
              {colCriterion.label}
            </span>
            <span className="text-[9px] sm:text-[10px] text-muted-foreground font-medium hidden sm:inline-block">
              {colCriterion.type === "CLUB" ? "Club" : colCriterion.type === "NATIONALITY" ? "Nation" : colCriterion.type === "POSITION" ? "Position" : "League"}
            </span>
          </div>
        ))}

        {/* Rows 0, 1, 2 */}
        {grid.map((rowCells, rIdx) => {
          const rowCriterion = board.rowCriteria[rIdx];
          return (
            <React.Fragment key={`row-${rIdx}`}>
              {/* Left Row Header */}
              <div className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl bg-surface border border-border text-center shadow-xs">
                {rowCriterion.badgeIcon && (
                  <span className="text-sm sm:text-base mb-0.5">{rowCriterion.badgeIcon}</span>
                )}
                <span className="text-xs sm:text-sm font-extrabold text-foreground tracking-tight line-clamp-2">
                  {rowCriterion.label}
                </span>
                <span className="text-[9px] sm:text-[10px] text-muted-foreground font-medium hidden sm:inline-block">
                  {rowCriterion.type === "CLUB" ? "Club" : rowCriterion.type === "NATIONALITY" ? "Nation" : "Criteria"}
                </span>
              </div>

              {/* 3 Cells in Row */}
              {rowCells.map((cell, cIdx) => {
                const isSelected =
                  selectedCellCoords?.row === rIdx && selectedCellCoords?.col === cIdx;
                return (
                  <GridCellView
                    key={`cell-${rIdx}-${cIdx}`}
                    cell={cell}
                    isSelected={isSelected}
                    onSelectCell={onSelectCell}
                  />
                );
              })}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
