"use client";

import React from "react";
import Link from "next/link";

export interface GameShellProps {
  title: string;
  gameType?: string;
  difficulty?: string;
  mode?: string;
  children: React.ReactNode;
  headerActions?: React.ReactNode;
  footerActions?: React.ReactNode;
  onNewGame?: () => void;
  onReset?: () => void;
  className?: string;
}

export function GameShell({
  title,
  difficulty,
  mode,
  children,
  headerActions,
  footerActions,
  onNewGame,
  onReset,
  className = "",
}: GameShellProps) {
  return (
    <div className={`flex min-h-screen flex-col bg-background text-foreground antialiased ${className}`}>
      {/* Universal Game Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-bold text-muted-foreground transition hover:text-foreground"
              aria-label="Return to FootballMiniverse home"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span className="hidden sm:inline">FootballMiniverse</span>
            </Link>

            <span className="text-border">/</span>
            <h1 className="text-sm sm:text-base font-black tracking-tight text-foreground truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {difficulty && (
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {difficulty}
              </span>
            )}
            {mode && mode !== "single-player" && (
              <span className="rounded-md border border-border bg-surface-elevated px-2 py-0.5 text-xs font-medium text-muted-foreground uppercase">
                {mode}
              </span>
            )}
            {headerActions}
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      {/* Optional Footer Controls */}
      {footerActions && (
        <footer className="border-t border-border/60 bg-surface/40 py-3">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6">
            {footerActions}
          </div>
        </footer>
      )}
    </div>
  );
}
