import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { GuessThePlayerGame } from "@/features/games/guess-the-player";

export const metadata: Metadata = {
  title: "Guess the Player — Football Deduction Trivia | FootballMiniverse",
  description:
    "Test your football knowledge in Guess the Player. Identify mystery footballers through progressive clues: clubs, career timeline, nationality, and trophies.",
};

export default function GuessThePlayerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* Shell Navbar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex items-center gap-2 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/"
                  className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href="/#games"
                  className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                >
                  Games
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-foreground" aria-current="page">
                Guess the Player
              </li>
            </ol>
          </nav>

          {/* Interactive Game Feature */}
          <GuessThePlayerGame />
        </div>
      </main>

      {/* Shell Footer */}
      <Footer />
    </div>
  );
}
