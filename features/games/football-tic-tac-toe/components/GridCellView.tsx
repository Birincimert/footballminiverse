"use client";

import React from "react";
import type { GridCell } from "../domain/types";

interface GridCellViewProps {
  cell: GridCell;
  isSelected: boolean;
  onSelectCell: (row: number, col: number) => void;
}

export function GridCellView({ cell, isSelected, onSelectCell }: GridCellViewProps) {
  const isOccupied = cell.occupiedBy !== null;
  const player = cell.occupiedBy;

  const handleClick = () => {
    if (!isOccupied) {
      onSelectCell(cell.row, cell.col);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === "Enter" || e.key === " ") && !isOccupied) {
      e.preventDefault();
      onSelectCell(cell.row, cell.col);
    }
  };

  if (isOccupied && player) {
    return (
      <div
        className="relative flex flex-col justify-between p-2.5 sm:p-3.5 rounded-xl border border-primary/40 bg-surface-elevated/90 shadow-sm shadow-primary/10 transition-all aspect-square text-left select-none animate-in fade-in zoom-in-95 duration-200"
        aria-label={`Cell row ${cell.row + 1}, column ${cell.col + 1}: Claimed by ${player.displayName}`}
      >
        {/* Top bar: Flag and Status Checkmark */}
        <div className="flex items-center justify-between w-full">
          <span className="text-base sm:text-lg" title={player.nationality.name}>
            {player.nationality.flagEmoji}
          </span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/20 text-primary border border-primary/30">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </span>
        </div>

        {/* Player Name and Position */}
        <div className="mt-auto">
          <p className="text-xs sm:text-sm font-extrabold text-foreground tracking-tight leading-tight line-clamp-2">
            {player.displayName}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground font-medium mt-0.5 truncate">
            {player.specificPosition}
          </p>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`Select empty cell for ${cell.rowCriterion.label} and ${cell.colCriterion.label}`}
      className={`group relative flex flex-col items-center justify-center p-2.5 sm:p-4 rounded-xl border transition-all duration-200 aspect-square text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        isSelected
          ? "border-primary bg-primary/10 shadow-md shadow-primary/20 scale-[0.98]"
          : "border-border/80 border-dashed bg-surface/50 hover:bg-surface-elevated hover:border-primary/50 hover:shadow-sm"
      }`}
    >
      <div className="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
        <div
          className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-all ${
            isSelected
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-surface-elevated border-border text-muted-foreground group-hover:text-primary group-hover:border-primary/40 group-hover:scale-110"
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground group-hover:text-foreground">
          {isSelected ? "Selecting..." : "Pick Player"}
        </span>
      </div>
    </button>
  );
}
