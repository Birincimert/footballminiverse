import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { GameDiscovery } from "@/components/home/GameDiscovery";
import { SquadBuilderPromo } from "@/components/home/SquadBuilderPromo";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* Navigation Header */}
      <Navbar />

      {/* Main Content Sections */}
      <main className="flex-1">
        <HeroSection />
        <GameDiscovery />
        <SquadBuilderPromo />
      </main>

      {/* Site Footer */}
      <Footer />
    </div>
  );
}
