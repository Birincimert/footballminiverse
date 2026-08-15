import { GameCard } from "./GameCard";
import type { GamePreview } from "./types";

const INITIAL_GAMES: GamePreview[] = [
  {
    id: "tic-tac-toe",
    slug: "football-tic-tac-toe",
    title: "Football Tic-Tac-Toe",
    category: "Tactics & Trivia",
    description:
      "Match players who played for both clubs or won specific trophies to conquer the 3x3 tactical grid.",
    status: "Available",
    iconType: "grid",
  },
  {
    id: "guess-the-player",
    slug: "guess-the-player",
    title: "Guess the Player",
    category: "Identity Challenge",
    description:
      "Uncover the mystery footballer through progressive clues: clubs, nationality, age, and iconic stats.",
    status: "Coming Soon",
    iconType: "user",
  },
  {
    id: "career-path",
    slug: "career-path",
    title: "Career Path",
    category: "Transfer Trivia",
    description:
      "Trace the transfer history and timeline of clubs to identify the legendary player behind the journey.",
    status: "Coming Soon",
    iconType: "route",
  },
  {
    id: "lineup-guess",
    slug: "lineup-guess",
    title: "Lineup Guess",
    category: "Starting XI",
    description:
      "Complete iconic starting lineups from historic UEFA Champions League finals, World Cups, and classic derbies.",
    status: "Coming Soon",
    iconType: "lineup",
  },
  {
    id: "football-wordle",
    slug: "football-wordle",
    title: "Football Wordle",
    category: "Daily Wordplay",
    description:
      "Guess the mystery footballer in six attempts with color-coded feedback on clubs, nationality, and position.",
    status: "Coming Soon",
    iconType: "wordle",
  },
  {
    id: "pack-opening",
    slug: "pack-opening",
    title: "Pack Opening",
    category: "Collection & Cards",
    description:
      "Open virtual player packs, collect rare cards, assemble player decks, and build your platform collection.",
    status: "Coming Soon",
    iconType: "pack",
  },
];

export function GameDiscovery() {
  return (
    <section id="games" className="py-16 md:py-24 border-t border-border/60 bg-surface/30 scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
            Minigame Universe
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Play & Discover
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            Choose your challenge and test your football mastery across diverse game modes designed for all fans.
          </p>
        </div>

        {/* Game Cards Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {INITIAL_GAMES.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </div>
    </section>
  );
}
