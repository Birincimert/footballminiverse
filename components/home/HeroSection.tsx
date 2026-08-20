"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";

export function HeroSection() {
  const { t } = useTranslation();

  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
      {/* Background Decorative Pitch & Glow Effects */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center opacity-30"
        aria-hidden="true"
      >
        <div className="h-[450px] w-[650px] rounded-full bg-primary/20 blur-[130px]" />
        <div className="absolute h-[300px] w-[300px] rounded-full bg-info/10 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Badge Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface px-3.5 py-1 text-xs font-semibold text-primary shadow-sm mb-6">
          <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
          {t("hero.badge")}
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl md:text-7xl max-w-4xl mx-auto leading-[1.1]">
          {t("hero.titleLead")}
          <span className="bg-gradient-to-r from-primary via-emerald-400 to-teal-300 bg-clip-text text-transparent">
            {t("hero.miniverse")}
          </span>
        </h1>

        {/* Supporting Copy */}
        <p className="mt-6 max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground leading-relaxed">
          {t("hero.subtitle")}
        </p>

        {/* Hero Action CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="#games"
            className="w-full sm:w-auto inline-flex h-12 items-center justify-center rounded-xl bg-primary px-8 text-sm sm:text-base font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t("hero.exploreGames")}
          </Link>
          <Link
            href="#squad-builder"
            className="w-full sm:w-auto inline-flex h-12 items-center justify-center rounded-xl border border-border bg-surface px-8 text-sm sm:text-base font-semibold text-foreground transition-all hover:bg-surface-elevated active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t("hero.buildSquad")}
          </Link>
        </div>

        {/* Feature Highlights Strip */}
        <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-3xl mx-auto pt-8 border-t border-border/60">
          <div className="flex flex-col items-center">
            <span className="text-xl sm:text-2xl font-extrabold text-foreground">{t("hero.statsGames")}</span>
            <span className="text-xs text-muted-foreground mt-1">{t("hero.statsGamesLabel")}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xl sm:text-2xl font-extrabold text-primary">{t("hero.statsKnowledge")}</span>
            <span className="text-xs text-muted-foreground mt-1">{t("hero.statsKnowledgeLabel")}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xl sm:text-2xl font-extrabold text-foreground">{t("hero.statsDaily")}</span>
            <span className="text-xs text-muted-foreground mt-1">{t("hero.statsDailyLabel")}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xl sm:text-2xl font-extrabold text-primary">{t("hero.statsTactical")}</span>
            <span className="text-xs text-muted-foreground mt-1">{t("hero.statsTacticalLabel")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
