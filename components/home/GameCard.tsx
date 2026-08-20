"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import type { GamePreview } from "./types";

interface GameCardProps {
  game: GamePreview;
}

function GameIcon({ type }: { type: GamePreview["iconType"] }) {
  switch (type) {
    case "grid":
      return (
        <svg
          className="h-6 w-6 text-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M3 9h18" />
          <path d="M3 15h18" />
          <path d="M9 3v18" />
          <path d="M15 3v18" />
        </svg>
      );
    case "user":
      return (
        <svg
          className="h-6 w-6 text-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
          <circle cx="17" cy="6" r="2" />
        </svg>
      );
    case "route":
      return (
        <svg
          className="h-6 w-6 text-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="6" cy="19" r="3" />
          <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
          <circle cx="18" cy="5" r="3" />
        </svg>
      );
    case "lineup":
      return (
        <svg
          className="h-6 w-6 text-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <line x1="3" x2="21" y1="12" y2="12" />
          <circle cx="12" cy="12" r="3" />
          <path d="M9 3v3h6V3" />
          <path d="M9 21v-3h6v3" />
        </svg>
      );
    case "wordle":
      return (
        <svg
          className="h-6 w-6 text-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="6" height="6" x="3" y="3" rx="1" />
          <rect width="6" height="6" x="11" y="3" rx="1" />
          <rect width="6" height="6" x="15" y="11" rx="1" />
          <rect width="6" height="6" x="3" y="11" rx="1" />
          <rect width="6" height="6" x="11" y="11" rx="1" />
        </svg>
      );
    case "pack":
      return (
        <svg
          className="h-6 w-6 text-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="14" height="20" x="5" y="2" rx="2" />
          <path d="M12 6v12" />
          <path d="M8 12h8" />
        </svg>
      );
  }
}

export function GameCard({ game }: GameCardProps) {
  const { t } = useTranslation();

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:bg-surface-elevated hover:shadow-lg hover:shadow-primary/5">
      <div>
        {/* Top bar: Icon and Category Badge */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-elevated border border-border/80 group-hover:border-primary/40 group-hover:bg-background transition-colors">
            <GameIcon type={game.iconType} />
          </div>
          <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {game.category}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
          {game.title}
        </h3>

        {/* Description */}
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-3">
          {game.description}
        </p>
      </div>

      {/* Card Action Link / Affordance */}
      <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between">
        <span
          className={`text-xs font-semibold flex items-center gap-1.5 ${
            game.status === "Available" ? "text-primary" : "text-muted-foreground"
          }`}
        >
          {game.status === "Available" ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              {t("discovery.playChallenge")}
            </>
          ) : (
            t("discovery.statusComingSoon")
          )}
        </span>

        {game.status === "Available" ? (
          <Link
            href={`/games/${game.slug}`}
            className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm hover:brightness-110 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`${t("discovery.playNow")} - ${game.title}`}
          >
            {t("discovery.playNow")}
          </Link>
        ) : (
          <span
            className="inline-flex h-8 items-center justify-center rounded-lg bg-surface-elevated px-3 text-xs font-medium text-muted-foreground/80 border border-border cursor-not-allowed select-none"
            aria-label={`${game.title} - ${t("discovery.inDevelopment")}`}
          >
            {t("discovery.inDevelopment")}
          </span>
        )}
      </div>
    </article>
  );
}
