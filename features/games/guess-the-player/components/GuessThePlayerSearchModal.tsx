"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { PlayerAvatar } from "@/components/football";
import { useTranslation } from "@/lib/i18n";

export interface SearchCandidatePlayer {
  id: string;
  displayName: string;
  fullName: string;
  slug: string;
  avatarUrl?: string | null;
  nationality: {
    id: string;
    name: string;
    code: string;
    flagEmoji: string;
  };
  positionCategory: string;
  specificPosition?: string;
  currentClubName?: string;
}

interface GuessThePlayerSearchModalProps {
  isOpen: boolean;
  onSelectPlayer: (player: SearchCandidatePlayer) => void;
  onClose: () => void;
}

export function GuessThePlayerSearchModal({
  isOpen,
  onSelectPlayer,
  onClose,
}: GuessThePlayerSearchModalProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [candidates, setCandidates] = useState<SearchCandidatePlayer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setSearchQuery("");
    setCandidates([]);
    setHighlightedIndex(0);
    onClose();
  }, [onClose]);

  // Debounced search query
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsLoading(true);
      setSearchError(null);

      try {
        const url = `/api/players/search?q=${encodeURIComponent(trimmed)}&limit=30`;
        const res = await fetch(url, { signal: controller.signal });

        if (cancelled) return;
        if (!res.ok) {
          throw new Error("Failed to search players");
        }

        const json = await res.json();
        const rawList: Record<string, unknown>[] = Array.isArray(json.data)
          ? (json.data as Record<string, unknown>[])
          : Array.isArray(json)
          ? (json as Record<string, unknown>[])
          : [];

        if (cancelled) return;

        const mapped: SearchCandidatePlayer[] = rawList.map((item) => {
          const nat = item.nationality as
            | { id?: string; name?: string; code?: string; flagEmoji?: string }
            | undefined;

          return {
            id: (item.id as string) || "",
            displayName: (item.displayName as string) || (item.fullName as string) || "",
            fullName: (item.fullName as string) || "",
            slug: (item.slug as string) || "",
            avatarUrl: (item.avatarUrl as string | null) || null,
            nationality: {
              id: nat?.id || (item.nationalityId as string) || "unknown",
              name: nat?.name || "International",
              code: nat?.code || "GL",
              flagEmoji: nat?.flagEmoji || "🌐",
            },
            positionCategory: (item.positionCategory as string) || "Midfielder",
            specificPosition: item.specificPosition as string | undefined,
            currentClubName: item.currentClubName as string | undefined,
          };
        });

        setCandidates(mapped);
        setHighlightedIndex(0);
      } catch (err: unknown) {
        if (!cancelled && (err as { name?: string }).name !== "AbortError") {
          setSearchError("Player search service is temporarily unavailable.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }

      if (candidates.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = (prev + 1) % candidates.length;
          scrollHighlightedIntoView(next);
          return next;
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = (prev - 1 + candidates.length) % candidates.length;
          scrollHighlightedIntoView(next);
          return next;
        });
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = candidates[highlightedIndex];
        if (selected) {
          onSelectPlayer(selected);
          handleClose();
        }
      }
    },
    [candidates, handleClose, highlightedIndex, onSelectPlayer]
  );

  const scrollHighlightedIntoView = (index: number) => {
    if (!listRef.current) return;
    const item = listRef.current.children[index] as HTMLElement | undefined;
    item?.scrollIntoView({ block: "nearest" });
  };

  if (!isOpen) return null;

  const trimmed = searchQuery.trim();
  const displayedCandidates = trimmed ? candidates : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-search-title"
      onClick={handleClose}
    >
      <div
        className="relative flex flex-col w-full max-w-lg max-h-[85vh] rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Modal Header & Search Bar */}
        <div className="flex flex-col gap-3 p-4 sm:p-5 border-b border-border/80 bg-surface-elevated/80">
          <div className="flex items-center justify-between">
            <h3 id="player-search-title" className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <span>🔍</span>
              <span>{t("game.guessThePlayer.search.title")}</span>
            </h3>

            <button
              type="button"
              onClick={handleClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-overlay hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={t("game.guessThePlayer.search.keyboardExit")}
            >
              ✕
            </button>
          </div>

          {/* Search Input */}
          <div className="relative flex items-center">
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("game.guessThePlayer.search.placeholder")}
              className="w-full h-12 pl-10 pr-10 rounded-xl border border-border bg-surface text-sm sm:text-base font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all shadow-inner"
              aria-label={t("game.guessThePlayer.search.title")}
            />
            <div className="absolute left-3.5 text-muted-foreground pointer-events-none" aria-hidden="true">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>

            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCandidates([]);
                  inputRef.current?.focus();
                }}
                className="absolute right-3 text-muted-foreground hover:text-foreground text-sm p-1 rounded-md"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Modal Body: Results List */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 min-h-[220px]">
          {isLoading && (
            <div className="space-y-2 p-2" aria-label="Loading footballers">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-surface-elevated animate-pulse">
                  <div className="h-10 w-10 rounded-full bg-surface-overlay shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-4 w-1/3 rounded bg-surface-overlay" />
                    <div className="h-3 w-1/4 rounded bg-surface-overlay" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && searchError && (
            <div className="p-6 text-center text-sm text-danger">
              <p>{searchError}</p>
            </div>
          )}

          {!isLoading && !trimmed && (
            <div className="p-8 text-center text-muted-foreground">
              <span className="text-3xl mb-2 block">⚽</span>
              <h4 className="text-sm font-bold text-foreground">
                {t("game.guessThePlayer.search.emptyTitle")}
              </h4>
              <p className="text-xs mt-1 text-muted-foreground/80 max-w-xs mx-auto">
                {t("game.guessThePlayer.search.emptySubtitle")}
              </p>
            </div>
          )}

          {!isLoading && trimmed && displayedCandidates.length === 0 && (
            <div className="p-8 text-center text-muted-foreground">
              <span className="text-3xl mb-2 block">🔍</span>
              <h4 className="text-sm font-bold text-foreground">
                {t("game.guessThePlayer.search.noResultsTitle", { query: searchQuery })}
              </h4>
              <p className="text-xs mt-1 text-muted-foreground/80">
                {t("game.guessThePlayer.search.noResultsSubtitle")}
              </p>
            </div>
          )}

          {!isLoading && displayedCandidates.length > 0 && (
            <ul ref={listRef} className="space-y-1.5" role="listbox">
              {displayedCandidates.map((player, index) => {
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={player.id}
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => {
                      onSelectPlayer(player);
                      onClose();
                    }}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                      isHighlighted
                        ? "bg-primary/15 border border-primary/40 text-foreground shadow-xs"
                        : "bg-surface-elevated/60 hover:bg-surface-elevated border border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {/* Left: Avatar & Names */}
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar
                        playerId={player.id}
                        name={player.displayName}
                        src={player.avatarUrl}
                        size="sm"
                        className="h-10 w-10 shrink-0 rounded-full border border-border"
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-foreground truncate">
                            {player.displayName}
                          </span>
                          <span className="text-xs shrink-0" title={player.nationality.name}>
                            {player.nationality.flagEmoji}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {player.positionCategory}
                          {player.specificPosition && player.specificPosition !== player.positionCategory
                            ? ` · ${player.specificPosition}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    {/* Right: Select Action Button */}
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0 transition-colors ${
                        isHighlighted
                          ? "bg-primary text-primary-foreground font-bold"
                          : "bg-surface border border-border text-muted-foreground"
                      }`}
                    >
                      {t("game.guessThePlayer.makeGuess")}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Modal Footer: Keyboard Hints */}
        <div className="flex items-center justify-between p-3 border-t border-border/80 bg-surface-elevated/40 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>{t("game.guessThePlayer.search.keyboardNavigate")}</span>
            <span>{t("game.guessThePlayer.search.keyboardSelect")}</span>
          </div>
          <span>{t("game.guessThePlayer.search.keyboardExit")}</span>
        </div>
      </div>
    </div>
  );
}
