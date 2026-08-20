"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { LanguageSelector } from "./LanguageSelector";

export function Navbar() {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md"
          aria-label="FootballMiniverse Home"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-elevated border border-border text-primary shadow-sm">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polygon points="12 6 16.5 9.5 15 15 9 15 7.5 9.5 12 6" />
              <path d="M12 2v4" />
              <path d="M22 12h-4" />
              <path d="M12 22v-4" />
              <path d="M2 12h4" />
              <path d="m19 19-3-3" />
              <path d="m5 5 3 3" />
              <path d="m19 5-3 3" />
              <path d="m5 19 3-3" />
            </svg>
          </div>
          <span className="font-bold text-lg tracking-tight text-foreground">
            Football<span className="text-primary">Miniverse</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:flex items-center gap-8 text-sm font-medium"
          aria-label="Main Navigation"
        >
          <Link
            href="#games"
            className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-1 py-0.5"
          >
            {t("nav.games")}
          </Link>
          <Link
            href="#squad-builder"
            className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-1 py-0.5"
          >
            {t("nav.squadBuilder")}
          </Link>
          <Link
            href="#collection"
            className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-1 py-0.5"
          >
            {t("nav.collection")}
          </Link>
        </nav>

        {/* Header Actions */}
        <div className="flex items-center gap-3">
          <LanguageSelector />
          <Link
            href="#games"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-xs sm:text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t("nav.playNow")}
          </Link>
        </div>
      </div>
    </header>
  );
}
