"use client";

import React, { useState, useEffect, useRef } from "react";
import type { CandidatePlayerDto, CellCriterion } from "../domain/types";

interface PlayerSearchModalProps {
  isOpen: boolean;
  rowCriterion: CellCriterion;
  colCriterion: CellCriterion;
  onSelectPlayer: (player: CandidatePlayerDto) => void;
  onClose: () => void;
}

export function PlayerSearchModal({
  isOpen,
  rowCriterion,
  colCriterion,
  onSelectPlayer,
  onClose,
}: PlayerSearchModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [candidates, setCandidates] = useState<CandidatePlayerDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setSearchQuery("");
      setCandidates([]);
      setHighlightedIndex(0);
    }
  }, [isOpen]);

  // Fetch search results from live database API
  useEffect(() => {
    let isCurrent = true;
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      setCandidates([]);
      return;
    }

    setIsLoading(true);
    const controller = new AbortController();

    const fetchPlayers = async () => {
      try {
        const res = await fetch(
          `/api/players/search?q=${encodeURIComponent(trimmedQuery)}&limit=15`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const json = await res.json();
        if (isCurrent && json.success && Array.isArray(json.data)) {
          const mapped: CandidatePlayerDto[] = json.data.map((item: any) => {
            const p = item.player || item;
            return {
              id: p.id,
              fullName: p.fullName || p.displayName,
              displayName: p.displayName || p.fullName,
              slug: p.slug,
              avatarUrl: p.avatarUrl,
              avatarInitial: (p.displayName || p.fullName || "FB").slice(0, 2).toUpperCase(),
              nationality: {
                id: p.nationality?.id || p.nationalityId || "unknown",
                name: p.nationality?.name || "International",
                code: p.nationality?.code || "GL",
                flagEmoji: p.nationality?.flagEmoji || "🌐",
              },
              positionCategory: p.positionCategory || "Forward",
              specificPosition: p.specificPosition || p.positionCategory || "Player",
              clubsPlayedFor: p.clubHistory?.map((ch: any) => ch.clubId) || [],
            };
          });
          setCandidates(mapped);
          setHighlightedIndex(0);
        }
      } catch (err: any) {
        if (err.name !== "AbortError" && isCurrent) {
          setCandidates([]);
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    const timer = setTimeout(fetchPlayers, 150);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < candidates.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter" && candidates[highlightedIndex]) {
      e.preventDefault();
      onSelectPlayer(candidates[highlightedIndex]);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-border bg-surface-elevated shadow-2xl shadow-black/50 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-border/80 bg-surface">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 id="search-modal-title" className="text-base sm:text-lg font-bold text-foreground">
              Select Footballer
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
              aria-label="Close player search modal"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Criteria Requirement Badges */}
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-surface-elevated/70 border border-border">
            <span className="text-xs text-muted-foreground font-medium">Must satisfy:</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              {rowCriterion.badgeIcon && <span>{rowCriterion.badgeIcon}</span>}
              {rowCriterion.label}
            </span>
            <span className="text-xs text-muted-foreground font-bold">&</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              {colCriterion.badgeIcon && <span>{colCriterion.badgeIcon}</span>}
              {colCriterion.label}
            </span>
          </div>

          {/* Search Input */}
          <div className="relative mt-3">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              )}
            </div>
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name (e.g. Ronaldo, Messi, Zidane, Özil)..."
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
            />
          </div>
        </div>

        {/* Candidate Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-border/40" role="listbox">
          {candidates.length > 0 ? (
            candidates.map((player, idx) => {
              const isHighlighted = idx === highlightedIndex;
              return (
                <div
                  key={player.id}
                  role="option"
                  aria-selected={isHighlighted}
                  onClick={() => onSelectPlayer(player)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                    isHighlighted
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "hover:bg-surface text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-sm ${
                        isHighlighted
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-surface text-primary border border-border"
                      }`}
                    >
                      {player.avatarInitial || player.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-sm truncate">{player.displayName}</span>
                        <span className="text-sm shrink-0" title={player.nationality.name}>
                          {player.nationality.flagEmoji}
                        </span>
                      </div>
                      <p
                        className={`text-xs truncate ${
                          isHighlighted ? "text-primary-foreground/80" : "text-muted-foreground"
                        }`}
                      >
                        {player.specificPosition} • {player.nationality.name}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-2">
                    <span
                      className={`text-xs font-semibold px-2 py-1 rounded-md ${
                        isHighlighted
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-surface-overlay text-muted-foreground"
                      }`}
                    >
                      Select &rarr;
                    </span>
                  </div>
                </div>
              );
            })
          ) : searchQuery.trim() ? (
            <div className="p-8 text-center text-muted-foreground">
              <p className="text-sm font-semibold text-foreground">No footballers found for "{searchQuery}"</p>
              <p className="text-xs mt-1">Check spelling or try a different name.</p>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <svg className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <p className="text-sm font-semibold text-foreground">Type a footballer's name to search</p>
              <p className="text-xs mt-1">Searching across 50,000+ real players.</p>
            </div>
          )}
        </div>

        {/* Modal Footer / Keyboard Hint */}
        <div className="p-3 border-t border-border/80 bg-surface/50 text-[11px] text-muted-foreground flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Use <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">↑</kbd> <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">↓</kbd> to navigate</span>
            <span>•</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">Enter</kbd> to select</span>
          </div>
          <span><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
