"use client";

import React, { useMemo } from "react";
import type { CellCriterion, GridCell, TicTacToeBoard } from "../domain/types";
import { GridCellView } from "./GridCellView";
import { ClubCrest, CompetitionBadge, CountryFlag } from "../../../../components/football";

interface TicTacToeBoardProps {
  board: TicTacToeBoard;
  grid: GridCell[][];
  selectedCellCoords: { row: number; col: number } | null;
  winningCells?: string[] | null;
  onSelectCell: (row: number, col: number) => void;
}

function renderCriterionMedia(criterion: CellCriterion) {
  if (criterion.type === "CLUB") {
    return (
      <ClubCrest
        clubId={criterion.value}
        name={criterion.label}
        size="lg"
        className="my-1 sm:my-1.5 drop-shadow-xs"
      />
    );
  }
  if (criterion.type === "NATIONALITY") {
    return (
      <CountryFlag
        countryCode={criterion.metadata?.countryCode || criterion.value}
        flagEmoji={criterion.badgeIcon}
        name={criterion.label}
        size="lg"
        className="my-1 sm:my-1.5 rounded-xs shadow-xs"
      />
    );
  }
  if (criterion.type === "COMPETITION") {
    return (
      <CompetitionBadge
        competitionId={criterion.value}
        name={criterion.label}
        size="lg"
        className="my-1 sm:my-1.5 drop-shadow-xs"
      />
    );
  }
  return (
    <span className="text-sm sm:text-lg my-1 sm:my-1.5 drop-shadow-xs">
      {criterion.badgeIcon || "⚡"}
    </span>
  );
}

export function TicTacToeBoard({
  board,
  grid,
  selectedCellCoords,
  winningCells,
  onSelectCell,
}: TicTacToeBoardProps) {
  // Compute which cells belong to completed 3-in-a-row lines
  const winningCellKeys = useMemo(() => {
    const keys = new Set<string>();

    if (winningCells !== undefined) {
      if (winningCells) {
        for (const wc of winningCells) {
          keys.add(wc);
        }
      }
      return keys;
    }

    // Check rows
    for (let r = 0; r < 3; r++) {
      if (grid[r].every((c) => c.occupiedBy !== null)) {
        for (let c = 0; c < 3; c++) keys.add(`${r}-${c}`);
      }
    }

    // Check cols
    for (let c = 0; c < 3; c++) {
      if (grid.every((row) => row[c].occupiedBy !== null)) {
        for (let r = 0; r < 3; r++) keys.add(`${r}-${c}`);
      }
    }

    // Check main diagonal
    if (grid[0][0].occupiedBy && grid[1][1].occupiedBy && grid[2][2].occupiedBy) {
      keys.add("0-0");
      keys.add("1-1");
      keys.add("2-2");
    }

    // Check anti-diagonal
    if (grid[0][2].occupiedBy && grid[1][1].occupiedBy && grid[2][0].occupiedBy) {
      keys.add("0-2");
      keys.add("1-1");
      keys.add("2-0");
    }

    return keys;
  }, [grid, winningCells]);

  return (
    <div className="w-full max-w-[620px] mx-auto select-none">
      {/* 4x4 Grid Container: Top-Left Header + 3 Column Headers + 3 Rows (Row Header + 3 Cells) */}
      <div
        role="grid"
        aria-label="Football Tic-Tac-Toe 3x3 Grid"
        className="grid grid-cols-[68px_repeat(3,minmax(0,1fr))] sm:grid-cols-[100px_repeat(3,minmax(0,1fr))] md:grid-cols-[116px_repeat(3,minmax(0,1fr))] gap-1.5 sm:gap-2.5 md:gap-3 items-stretch"
      >
        {/* Top-Left Empty / Tactical Brand Corner */}
        <div className="flex flex-col items-center justify-center p-2 rounded-xl sm:rounded-2xl bg-surface/60 border border-border/80 text-muted-foreground/80 shadow-xs">
          <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
          <span className="text-[9px] uppercase font-black tracking-widest text-primary mt-1 hidden sm:inline-block">
            3&times;3 Grid
          </span>
        </div>

        {/* Top Column Headers */}
        {board.colCriteria.map((colCriterion, idx) => (
          <div
            key={colCriterion.id || `col-${idx}`}
            role="columnheader"
            title={`${colCriterion.type}: ${colCriterion.label}`}
            className="flex flex-col items-center justify-center p-1.5 sm:p-2.5 md:p-3 rounded-xl sm:rounded-2xl bg-surface/90 border border-border/90 text-center shadow-xs overflow-hidden transition-colors hover:border-border-muted"
          >
            <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-full bg-surface-elevated text-primary/90 border border-border/60 mb-0.5 sm:mb-1 shrink-0">
              {colCriterion.type === "CLUB"
                ? "Club"
                : colCriterion.type === "NATIONALITY"
                ? "Nation"
                : colCriterion.type === "COMPETITION"
                ? "League"
                : "Criterion"}
            </span>

            {renderCriterionMedia(colCriterion)}

            <span className="text-[10px] sm:text-xs md:text-sm font-extrabold text-foreground tracking-tight leading-tight line-clamp-2 px-0.5">
              {colCriterion.label}
            </span>
          </div>
        ))}

        {/* Rows 0, 1, 2 */}
        {grid.map((rowCells, rIdx) => {
          const rowCriterion = board.rowCriteria[rIdx];
          return (
            <React.Fragment key={`row-${rIdx}`}>
              {/* Left Row Header */}
              <div
                role="rowheader"
                title={`${rowCriterion.type}: ${rowCriterion.label}`}
                className="flex flex-col items-center justify-center p-1.5 sm:p-2.5 md:p-3 rounded-xl sm:rounded-2xl bg-surface/90 border border-border/90 text-center shadow-xs overflow-hidden transition-colors hover:border-border-muted"
              >
                <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-full bg-surface-elevated text-primary/90 border border-border/60 mb-0.5 sm:mb-1 shrink-0">
                  {rowCriterion.type === "CLUB"
                    ? "Club"
                    : rowCriterion.type === "NATIONALITY"
                    ? "Nation"
                    : rowCriterion.type === "COMPETITION"
                    ? "League"
                    : "Criterion"}
                </span>

                {renderCriterionMedia(rowCriterion)}

                <span className="text-[10px] sm:text-xs md:text-sm font-extrabold text-foreground tracking-tight leading-tight line-clamp-2 px-0.5">
                  {rowCriterion.label}
                </span>
              </div>

              {/* 3 Cells in Row */}
              {rowCells.map((cell, cIdx) => {
                const isSelected =
                  selectedCellCoords?.row === rIdx && selectedCellCoords?.col === cIdx;
                const isPartOfWinningLine = winningCellKeys.has(`${rIdx}-${cIdx}`);
                return (
                  <GridCellView
                    key={`cell-${rIdx}-${cIdx}`}
                    cell={cell}
                    isSelected={isSelected}
                    isPartOfWinningLine={isPartOfWinningLine}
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

