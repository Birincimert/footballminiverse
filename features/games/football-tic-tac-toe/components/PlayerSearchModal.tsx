"use client";

import React, { useState, useEffect, useRef } from "react";
import type { CandidatePlayerDto, CellCriterion } from "../domain/types";
import { ClubCrest, CompetitionBadge, CountryFlag, PlayerAvatar } from "../../../../components/football";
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
  const [searchError, setSearchError] = useState<string | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset all state when modal opens, focus input
  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setCandidates([]);
      setSearchError(null);
      setHighlightedIndex(0);
      setIsLoading(false);
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Debounced fetch from live database API
  useEffect(() => {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      setCandidates([]);
      setSearchError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    setIsLoading(true);
    setSearchError(null);

    const timer = setTimeout(async () => {
      if (cancelled) return;

      try {
        const url = `/api/players/search?q=${encodeURIComponent(trimmedQuery)}&limit=30`;
        const res = await fetch(url, { signal: controller.signal });

        if (cancelled) return;

        if (!res.ok) {
          throw new Error("Oyuncu arama servisi geçici olarak yanıt vermedi.");
        }

        const json: { data?: unknown; results?: unknown } = await res.json();

        const rawList: Record<string, unknown>[] = Array.isArray(json.data)
          ? (json.data as Record<string, unknown>[])
          : Array.isArray(json)
          ? (json as Record<string, unknown>[])
          : Array.isArray((json as Record<string, unknown>).results)
          ? ((json as Record<string, unknown>).results as Record<string, unknown>[])
          : [];

        if (cancelled) return;

        const mapped: CandidatePlayerDto[] = rawList.map((item) => {
          const id = (item.id as string) ?? "";
          const displayName =
            (item.displayName as string) ||
            (item.name as string) ||
            "";
          const fullName = (item.fullName as string) || displayName;
          const slug = (item.slug as string) ?? "";
          const avatarUrl =
            (item.avatarUrl as string | null) ||
            ((item.media as Record<string, unknown> | undefined)?.url as string | null) ||
            null;
          const nat = item.nationality as
            | { id?: string; name?: string; code?: string; flagEmoji?: string }
            | undefined;
          const positionCategory = (item.positionCategory as string) || "Midfielder";
          const specificPosition = (item.specificPosition as string) || positionCategory;

          const clubHistory = item.clubHistory as Array<{ clubId: string }> | undefined;
          const currentClubId = item.currentClubId as string | null | undefined;
          const clubsFromHistory = clubHistory?.map((ch) => ch.clubId) ?? [];
          const clubsPlayedFor =
            clubsFromHistory.length > 0
              ? clubsFromHistory
              : currentClubId
              ? [currentClubId]
              : [];

          return {
            id,
            fullName,
            displayName,
            slug,
            avatarUrl,
            avatarInitial: (displayName || fullName || "FB").slice(0, 2).toUpperCase(),
            nationality: {
              id: nat?.id || (item.nationalityId as string) || "unknown",
              name: nat?.name || "International",
              code: nat?.code || "GL",
              flagEmoji: nat?.flagEmoji || "🌐",
            },
            positionCategory,
            specificPosition,
            clubsPlayedFor,
          };
        });

        setCandidates(mapped);
        setHighlightedIndex(0);
        setSearchError(null);
      } catch (err: unknown) {
        if (cancelled || (err as Error)?.name === "AbortError") return;
        console.warn("[PlayerSearchModal] API fetch fallback:", err);

        // High-reliability offline/cold-start fallback
        try {
          const { CURATED_FALLBACK_PLAYERS } = await import(
            "../../../football-data/infrastructure/persistence/curated-fallback-data"
          );
          const { normalizeSearchText } = await import(
            "../../../football-data/infrastructure/search/text-normalizer"
          );

          const qNorm = normalizeSearchText(trimmedQuery);
          const tokens = qNorm.split(/\s+/).filter(Boolean);

          const fallbackMatches = CURATED_FALLBACK_PLAYERS.filter((p) => {
            const names = [p.displayName, p.fullName, p.knownAs, p.slug]
              .filter(Boolean)
              .map(normalizeSearchText);

            if (names.some((n) => n.includes(qNorm))) return true;
            if (tokens.length >= 2 && tokens.every((tok) => names.some((n) => n.includes(tok))))
              return true;
            return false;
          }).slice(0, 30);

          if (fallbackMatches.length > 0) {
            const mappedFallback: CandidatePlayerDto[] = fallbackMatches.map((p) => ({
              id: p.id,
              fullName: p.fullName || p.displayName,
              displayName: p.displayName,
              slug: p.slug,
              avatarUrl: p.avatarUrl || null,
              avatarInitial: (p.displayName || p.fullName || "FB").slice(0, 2).toUpperCase(),
              nationality: {
                id: p.nationality?.id || p.nationalityId || "unknown",
                name: p.nationality?.name || "International",
                code: p.nationality?.code || "GL",
                flagEmoji: p.nationality?.flagEmoji || "🌐",
              },
              positionCategory: p.positionCategory || "Midfielder",
              specificPosition: p.specificPosition || p.positionCategory || "Midfielder",
              clubsPlayedFor:
                p.clubHistory?.map((ch) => ch.clubId) || (p.currentClubId ? [p.currentClubId] : []),
            }));

            if (!cancelled) {
              setCandidates(mappedFallback);
              setHighlightedIndex(0);
              setSearchError(null);
            }
            return;
          }
        } catch {
          // Ignore fallback load error
        }

        if (!cancelled) {
          setSearchError(null);
          setCandidates([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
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
                  setSearchError(null);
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
                  setSearchError(null);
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

        {/* Candidate Results List */}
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
                  {/* Left: Avatar + Player Name & Position */}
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
          ) : searchError ? (
            <div className="p-8 text-center text-muted-foreground">
              <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="text-sm font-bold text-foreground">Arama hatası</p>
              <p className="text-xs mt-1 font-mono opacity-70">{searchError}</p>
            </div>
          ) : searchQuery.trim() && !isLoading ? (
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
          ) : !searchQuery.trim() ? (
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
          ) : null}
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
