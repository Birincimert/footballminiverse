"use client";

import { useTranslation } from "@/lib/i18n";
import { GameCard } from "./GameCard";
import type { GamePreview } from "./types";

export function GameDiscovery() {
  const { t } = useTranslation();

  const games: GamePreview[] = [
    {
      id: "tic-tac-toe",
      slug: "football-tic-tac-toe",
      title: t("discovery.games.ticTacToe.title"),
      category: t("discovery.games.ticTacToe.category"),
      description: t("discovery.games.ticTacToe.description"),
      status: "Available",
      iconType: "grid",
    },
    {
      id: "guess-the-player",
      slug: "guess-the-player",
      title: t("discovery.games.guessThePlayer.title"),
      category: t("discovery.games.guessThePlayer.category"),
      description: t("discovery.games.guessThePlayer.description"),
      status: "Coming Soon",
      iconType: "user",
    },
    {
      id: "career-path",
      slug: "career-path",
      title: t("discovery.games.careerPath.title"),
      category: t("discovery.games.careerPath.category"),
      description: t("discovery.games.careerPath.description"),
      status: "Coming Soon",
      iconType: "route",
    },
    {
      id: "lineup-guess",
      slug: "lineup-guess",
      title: t("discovery.games.lineupGuess.title"),
      category: t("discovery.games.lineupGuess.category"),
      description: t("discovery.games.lineupGuess.description"),
      status: "Coming Soon",
      iconType: "lineup",
    },
    {
      id: "football-wordle",
      slug: "football-wordle",
      title: t("discovery.games.footballWordle.title"),
      category: t("discovery.games.footballWordle.category"),
      description: t("discovery.games.footballWordle.description"),
      status: "Coming Soon",
      iconType: "wordle",
    },
    {
      id: "pack-opening",
      slug: "pack-opening",
      title: t("discovery.games.packOpening.title"),
      category: t("discovery.games.packOpening.category"),
      description: t("discovery.games.packOpening.description"),
      status: "Coming Soon",
      iconType: "pack",
    },
  ];

  return (
    <section id="games" className="py-16 md:py-24 border-t border-border/60 bg-surface/30 scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
            {t("discovery.badge")}
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {t("discovery.title")}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            {t("discovery.subtitle")}
          </p>
        </div>

        {/* Game Cards Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </div>
    </section>
  );
}
