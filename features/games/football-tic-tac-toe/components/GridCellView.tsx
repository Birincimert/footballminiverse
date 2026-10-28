"use client";

import React from "react";
import type { GridCell } from "../domain/types";
import { CountryFlag, PlayerAvatar } from "../../../../components/football";
import { useTranslation } from "@/lib/i18n";

interface GridCellViewProps {
  cell: GridCell;
  isSelected: boolean;
  isPartOfWinningLine?: boolean;
  onSelectCell: (row: number, col: number) => void;
}

export function GridCellView({
  cell,
  isSelected,
  isPartOfWinningLine = false,
  onSelectCell,
}: GridCellViewProps) {
  const { t } = useTranslation();
  const isOccupied = cell.occupiedBy !== null;
  const player = cell.occupiedBy;
  const ownerTeam = cell.ownerTeam ?? null;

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
    const teamCardClasses =
      ownerTeam === "BLUE"
        ? isPartOfWinningLine
          ? "border-sky-400 bg-sky-950/50 ring-2 ring-sky-400 shadow-lg shadow-sky-950/60 animate-line-glow"
          : "border-sky-500/60 bg-sky-950/30 shadow-sm shadow-sky-950/30"
        : ownerTeam === "RED"
        ? isPartOfWinningLine
          ? "border-rose-400 bg-rose-950/50 ring-2 ring-rose-400 shadow-lg shadow-rose-950/60 animate-line-glow"
          : "border-rose-500/60 bg-rose-950/30 shadow-sm shadow-rose-950/30"
        : isPartOfWinningLine
        ? "border-emerald-400 bg-surface-elevated/95 ring-2 ring-emerald-500/80 shadow-lg shadow-emerald-950/50 animate-line-glow"
        : "border-primary/40 bg-surface-elevated/90 shadow-sm shadow-primary/10 hover:border-primary/60";

    return (
      <div
        className={`relative flex flex-col justify-between p-2 sm:p-3 rounded-xl sm:rounded-2xl border transition-all aspect-square text-left select-none animate-cell-pop ${teamCardClasses}`}
        role="gridcell"
        aria-label={`Row ${cell.row + 1}, Col ${cell.col + 1}: ${player.displayName}, ${player.specificPosition}, ${player.nationality.name}${
          ownerTeam ? ` (${ownerTeam})` : ""
        }`}
      >
        {/* Top bar: Flag and Team/Success Badge */}
        <div className="flex items-center justify-between w-full gap-1">
          <CountryFlag
            countryCode={player.nationality.code}
            countryId={player.nationality.id}
            flagEmoji={player.nationality.flagEmoji}
            name={player.nationality.name}
            size="xs"
            className="rounded-xs shadow-xs"
          />
          {ownerTeam === "BLUE" ? (
            <span
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black bg-sky-500/25 text-sky-300 border border-sky-400/50 shrink-0"
              title={t("game.ticTacToe.multiplayer.blueBadge")}
            >
              <span>🔵</span>
              <span className="hidden sm:inline">{t("game.ticTacToe.multiplayer.blueBadge")}</span>
            </span>
          ) : ownerTeam === "RED" ? (
            <span
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black bg-rose-500/25 text-rose-300 border border-rose-400/50 shrink-0"
              title={t("game.ticTacToe.multiplayer.redBadge")}
            >
              <span>🔴</span>
              <span className="hidden sm:inline">{t("game.ticTacToe.multiplayer.redBadge")}</span>
            </span>
          ) : (
            <span
              className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0"
              title="Solved"
            >
              <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </span>
          )}
        </div>

        {/* Center / Avatar Area */}
        <div className="flex justify-center my-auto py-0.5">
          <PlayerAvatar
            playerId={player.id}
            slug={player.slug}
            src={player.avatarUrl}
            name={player.displayName}
            initials={player.avatarInitial}
            size="cell"
            shape="circle"
            className="ring-1 ring-border/80 shadow-xs"
          />
        </div>

        {/* Bottom bar: Player Name & Position */}
        <div className="mt-auto min-w-0 text-center sm:text-left">
          <p className="text-[10px] sm:text-xs md:text-sm font-extrabold text-foreground tracking-tight leading-tight truncate">
            {player.displayName}
          </p>
          <p className="text-[8px] sm:text-[10px] text-muted-foreground font-medium truncate mt-0.5 hidden xs:block sm:block">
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
      role="gridcell"
      aria-selected={isSelected}
      aria-label={`Empty cell row ${cell.row + 1}, column ${cell.col + 1}. Requires ${cell.rowCriterion.label} and ${cell.colCriterion.label}`}
      className={`group relative flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl sm:rounded-2xl border transition-all duration-200 aspect-square text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
        isSelected
          ? "border-primary bg-primary/15 ring-2 ring-primary shadow-lg shadow-primary/20 scale-[0.98]"
          : "border-border/70 border-dashed bg-surface/40 hover:bg-surface-elevated/70 hover:border-primary/50 hover:shadow-xs active:scale-[0.98]"
      }`}
    >
      <div className="flex flex-col items-center justify-center gap-1 sm:gap-1.5 pointer-events-none w-full">
        <div
          className={`flex h-7 w-7 sm:h-9 sm:w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 ${
            isSelected
              ? "bg-primary text-primary-foreground border-primary scale-110 shadow-sm"
              : "bg-surface-elevated border-border text-muted-foreground group-hover:text-primary group-hover:border-primary/50 group-hover:scale-105"
          }`}
        >
          <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <span
          className={`text-[9px] sm:text-xs font-bold transition-colors line-clamp-1 ${
            isSelected ? "text-primary font-extrabold" : "text-muted-foreground/80 group-hover:text-foreground"
          }`}
        >
          {isSelected ? "Selecting" : "Pick Player"}
        </span>
      </div>
    </button>
  );
}

