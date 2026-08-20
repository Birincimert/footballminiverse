"use client";

import React, { useState, useEffect, useRef } from "react";
import type { CandidatePlayerDto, CellCriterion } from "../domain/types";
import { ClubCrest, CompetitionBadge, CountryFlag, PlayerAvatar } from "../../../../components/football";
import { CURATED_FALLBACK_PLAYERS } from "../../../football-data/infrastructure/persistence/curated-fallback-data";
import { calculatePlayerMatchRank } from "../../../football-data/infrastructure/search/text-normalizer";
import { useTranslation } from "@/lib/i18n";

interface PlayerSearchModalProps {
  isOpen: boolean;
  rowCriterion: CellCriterion;
  colCriterion: CellCriterion;
  onSelectPlayer: (player: CandidatePlayerDto) => void;
  onClose: () => void;
}

function renderCriterionPill(criterion: CellCriterion) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-primary/15 text-primary border border-primary/30">
      {criterion.type === "CLUB" ? (
        <ClubCrest clubId={criterion.value} name={criterion.label} size="xs" />
      ) : criterion.type === "NATIONALITY" ? (
        <CountryFlag
          countryCode={criterion.metadata?.countryCode || criterion.value}
          flagEmoji={criterion.badgeIcon}
          name={criterion.label}
          size="xs"
          className="rounded-xs shadow-xs"
        />
      ) : criterion.type === "COMPETITION" ? (
        <CompetitionBadge competitionId={criterion.value} name={criterion.label} size="xs" />
      ) : criterion.badgeIcon ? (
        <span>{criterion.badgeIcon}</span>
      ) : null}
      <span>{criterion.label}</span>
    </span>
  );
}

export function PlayerSearchModal({
  isOpen,
  rowCriterion,
  colCriterion,
  onSelectPlayer,
  onClose,
}: PlayerSearchModalProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [candidates, setCandidates] = useState<CandidatePlayerDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  // Fetch search results from live database API with debounce
  useEffect(() => {
    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery) {
      return;
    }

    let isCurrent = true;
    const controller = new AbortController();

    const fetchPlayers = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/players/search?q=${encodeURIComponent(trimmedQuery)}&limit=15`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const json = await res.json();
        const rawList = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : Array.isArray(json?.results)
          ? json.results
          : [];

        if (isCurrent) {
          const mapped: CandidatePlayerDto[] = rawList.map(
            (item: { player?: Record<string, unknown> } & Record<string, unknown>) => {
              const p = (item.player || item) as {
                id: string;
                fullName?: string;
                displayName?: string;
                slug?: string;
                avatarUrl?: string | null;
                nationality?: { id?: string; name?: string; code?: string; flagEmoji?: string };
                nationalityId?: string;
                positionCategory?: string;
                specificPosition?: string;
                clubHistory?: Array<{ clubId: string }>;
              };
              return {
                id: p.id,
                fullName: p.fullName || p.displayName || "",
                displayName: p.displayName || p.fullName || "",
                slug: p.slug || "",
                avatarUrl:
                  p.avatarUrl ||
                  item.avatarUrl ||
                  ((item.media as Record<string, unknown>)?.url as string) ||
                  ((p as Record<string, unknown>).imageUrl as string) ||
                  null,
                avatarInitial: (p.displayName || p.fullName || "FB").slice(0, 2).toUpperCase(),
                nationality: {
                  id: p.nationality?.id || p.nationalityId || "unknown",
                  name: p.nationality?.name || "International",
                  code: p.nationality?.code || "GL",
                  flagEmoji: p.nationality?.flagEmoji || "🌐",
                },
                positionCategory: p.positionCategory || "Midfielder",
                specificPosition: p.specificPosition || p.positionCategory || "Player",
                clubsPlayedFor: p.clubHistory?.map((ch) => ch.clubId) || [],
              };
            }
          );
          setCandidates(mapped);
          setHighlightedIndex(0);
        }
      } catch (err: unknown) {
        if ((err as Error)?.name !== "AbortError" && isCurrent) {
          // Deterministic ranking search on curated fallback data
          const rankedFallback: Array<{
            player: (typeof CURATED_FALLBACK_PLAYERS)[number];
            rank: number;
            score: number;
          }> = [];

          for (const p of CURATED_FALLBACK_PLAYERS) {
            const match = calculatePlayerMatchRank(p, trimmedQuery);
            if (match) {
              rankedFallback.push({ player: p, rank: match.rank, score: match.score });
            }
          }

          rankedFallback.sort((a, b) => {
            if (a.rank !== b.rank) return a.rank - b.rank;
            if (a.score !== b.score) return b.score - a.score;
            const mvA = a.player.marketValueEur || 0;
            const mvB = b.player.marketValueEur || 0;
            if (mvB !== mvA) return mvB - mvA;
            return a.player.displayName.localeCompare(b.player.displayName);
          });

          const localMatches = rankedFallback.slice(0, 15).map((m) => m.player);

          setCandidates(
            localMatches.map((p) => ({
              id: p.id,
              fullName: p.fullName,
              displayName: p.displayName,
              slug: p.slug,
              avatarUrl: p.avatarUrl,
              avatarInitial: (p.displayName || "FB").slice(0, 2).toUpperCase(),
              nationality: {
                id: p.nationality?.id || p.nationalityId || "unknown",
                name: p.nationality?.name || "International",
                code: p.nationality?.code || "GL",
                flagEmoji: p.nationality?.flagEmoji || "🌐",
              },
              positionCategory: p.positionCategory,
              specificPosition: p.specificPosition || p.positionCategory,
              clubsPlayedFor: p.clubHistory?.map((ch) => ch.clubId) || [],
            }))
          );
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl sm:rounded-3xl border border-border bg-surface-elevated shadow-2xl shadow-black/60 overflow-hidden flex flex-col max-h-[88vh] animate-modal-in"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-border/80 bg-surface/90">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </span>
              <h2
                id="search-modal-title"
                className="text-base sm:text-lg font-black text-foreground tracking-tight"
              >
                {t("game.ticTacToe.search.title")}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors cursor-pointer"
              aria-label="Close footballer search modal"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Criteria Requirement Badges */}
          <div className="p-2.5 rounded-xl bg-surface-elevated/80 border border-border flex flex-col gap-1.5">
            <span className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">
              {t("game.ticTacToe.mustSatisfyBoth")}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {renderCriterionPill(rowCriterion)}
              <span className="text-xs text-muted-foreground font-black">&times;</span>
              {renderCriterionPill(colCriterion)}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative mt-3">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              )}
            </div>
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (!val.trim()) {
                  setCandidates([]);
                  setHighlightedIndex(0);
                }
              }}
              placeholder={t("game.ticTacToe.search.placeholder")}
              className="w-full pl-10 pr-10 py-3 text-sm bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all shadow-inner"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCandidates([]);
                  setHighlightedIndex(0);
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label={t("game.ticTacToe.search.clear")}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Candidate Results List — Strictly ONLY Player Name and Position */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-border/30" role="listbox">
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
                  className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl cursor-pointer transition-all duration-150 ${
                    isHighlighted
                      ? "bg-primary text-primary-foreground shadow-md"
                      : "hover:bg-surface text-foreground"
                  }`}
                >
                  {/* Left: Avatar + STRICTLY Player Name & Position */}
                  <div className="flex items-center gap-3 min-w-0">
                    <PlayerAvatar
                      playerId={player.id}
                      slug={player.slug}
                      src={player.avatarUrl}
                      name={player.displayName}
                      initials={player.avatarInitial}
                      size="md"
                      shape="rounded"
                      className={isHighlighted ? "ring-2 ring-primary-foreground/30" : ""}
                    />
                    <div className="min-w-0">
                      <div className="font-black text-sm truncate tracking-tight">
                        {player.displayName}
                      </div>
                      <p
                        className={`text-xs truncate font-medium ${
                          isHighlighted ? "text-primary-foreground/80" : "text-muted-foreground"
                        }`}
                      >
                        {player.specificPosition}
                      </p>
                    </div>
                  </div>

                  {/* Right: Select Action */}
                  <div className="text-right shrink-0 pl-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors ${
                        isHighlighted
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-surface-overlay/80 text-muted-foreground"
                      }`}
                    >
                      {t("game.ticTacToe.actions.select")}
                    </span>
                  </div>
                </div>
              );
            })
          ) : searchQuery.trim() ? (
            <div className="p-8 text-center text-muted-foreground">
              <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-surface flex items-center justify-center text-muted-foreground">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="text-sm font-bold text-foreground">
                {t("game.ticTacToe.search.noResultsTitle", { query: searchQuery })}
              </p>
              <p className="text-xs mt-1">
                {t("game.ticTacToe.search.noResultsSubtitle")}
              </p>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <p className="text-sm font-bold text-foreground">
                {t("game.ticTacToe.search.emptyTitle")}
              </p>
              <p className="text-xs mt-1 max-w-xs mx-auto">
                {t("game.ticTacToe.search.emptySubtitle")}
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer / Keyboard Hint */}
        <div className="p-3 border-t border-border/80 bg-surface/80 text-[11px] text-muted-foreground flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>
              {t("game.ticTacToe.search.keyboardNavigate")}{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">
                ↑
              </kbd>{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">
                ↓
              </kbd>
            </span>
            <span>&bull;</span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">
                Enter
              </kbd>{" "}
              {t("game.ticTacToe.search.keyboardSelect")}
            </span>
          </div>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">
              Esc
            </kbd>{" "}
            {t("game.ticTacToe.search.keyboardExit")}
          </span>
        </div>
      </div>
    </div>
  );
}
