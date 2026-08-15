import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TicTacToeGame } from "@/features/games/football-tic-tac-toe";

export const metadata: Metadata = {
  title: "Football Tic-Tac-Toe — Tactical 3x3 Grid Trivia | FootballMiniverse",
  description:
    "Test your football knowledge in Football Tic-Tac-Toe. Match world-class footballers who satisfy club, nationality, and trophy criteria in a 3x3 grid.",
};

export default function FootballTicTacToePage() {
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
                Football Tic-Tac-Toe
              </li>
            </ol>
          </nav>

          {/* Interactive Game Feature */}
          <TicTacToeGame />
        </div>
      </main>

      {/* Shell Footer */}
      <Footer />
    </div>
  );
}
