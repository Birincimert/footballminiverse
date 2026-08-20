"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="w-full border-t border-border bg-surface/50 text-muted-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          {/* Brand and Tagline */}
          <div className="flex flex-col items-center gap-2 text-center md:items-start md:text-left">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-bold text-base text-foreground transition-opacity hover:opacity-90"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-elevated border border-border text-primary">
                <svg
                  className="h-4 w-4"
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
              <span>
                Football<span className="text-primary">Miniverse</span>
              </span>
            </Link>
            <p className="text-xs text-muted-foreground">
              {t("footer.tagline")}
            </p>
          </div>

          {/* Navigation Links */}
          <nav
            className="flex flex-wrap justify-center gap-6 text-xs sm:text-sm font-medium"
            aria-label="Footer Navigation"
          >
            <Link
              href="#games"
              className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-1 py-0.5"
            >
              {t("footer.games")}
            </Link>
            <Link
              href="#squad-builder"
              className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-primary rounded-sm px-1 py-0.5"
            >
              {t("footer.squadBuilder")}
            </Link>
            <Link
              href="#collection"
              className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-primary rounded-sm px-1 py-0.5"
            >
              {t("footer.collection")}
            </Link>
          </nav>
        </div>

        {/* Copyright */}
        <div className="mt-8 border-t border-border/60 pt-6 text-center text-xs text-muted-foreground/80">
          <p>{t("footer.copyright", { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}
