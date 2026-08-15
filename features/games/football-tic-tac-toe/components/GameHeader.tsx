import React from "react";

interface GameHeaderProps {
  title: string;
  description: string;
  onRestart: () => void;
  onSwitchBoard: () => void;
  activePresetIndex: number;
  totalPresets: number;
}

export function GameHeader({
  title,
  description,
  onRestart,
  onSwitchBoard,
  activePresetIndex,
  totalPresets,
}: GameHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-border/70">
      <div>
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Tactics & Trivia
          </span>
          <span className="text-xs text-muted-foreground font-medium">
            Preset {activePresetIndex + 1} of {totalPresets} &bull; {title}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Football <span className="text-primary">Tic-Tac-Toe</span>
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-xl">
          {description}
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-start md:self-auto">
        <button
          type="button"
          onClick={onSwitchBoard}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-foreground bg-surface-elevated border border-border hover:border-primary/40 hover:bg-surface-overlay transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          title="Switch to another board preset"
        >
          <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Change Board
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-foreground bg-surface-elevated border border-border hover:border-danger/40 hover:text-danger hover:bg-surface-overlay transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          title="Clear current board and start over"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Reset
        </button>
      </div>
    </div>
  );
}
