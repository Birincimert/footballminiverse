import Link from "next/link";

export function SquadBuilderPromo() {
  return (
    <section id="squad-builder" className="py-16 md:py-24 border-t border-border/60 scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Column: Copy & Value Proposition */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-surface px-3 py-0.5 text-xs font-semibold text-primary mb-4">
              Coming Feature
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl leading-tight">
              Build Your Dream XI
            </h2>
            <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
              Create your ultimate tactical lineup. Select players from across leagues, configure dynamic formations, manage chemistry, bench depth, and share your masterpiece with the football community.
            </p>

            {/* Feature List */}
            <div className="mt-8 space-y-4 text-sm text-foreground/90">
              <div className="flex items-center gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span>Custom Formations (4-3-3, 4-2-3-1, 3-5-2 & more)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span>Player Chemistry & Cross-Era Lineup Crafting</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span>Instant Shareable Squad Graphic Cards</span>
              </div>
            </div>

            <div className="mt-8">
              <Link
                href="#games"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-surface border border-border px-6 text-sm font-semibold text-foreground transition-all hover:bg-surface-elevated hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Discover Available Games &rarr;
              </Link>
            </div>
          </div>

          {/* Right Column: Visual CSS Tactical Pitch Mockup */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-md rounded-2xl border border-border/80 bg-surface p-6 shadow-2xl">
              {/* Pitch Board */}
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-b from-emerald-950/80 to-emerald-900/60 p-4 shadow-inner">
                {/* Field Markings */}
                <div className="absolute inset-4 rounded-lg border border-primary/20 pointer-events-none" />
                <div className="absolute top-1/2 left-4 right-4 h-px bg-primary/20 pointer-events-none" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-16 w-16 rounded-full border border-primary/20 pointer-events-none" />
                <div className="absolute top-4 left-1/2 -translate-x-1/2 h-12 w-28 rounded-b-lg border-b border-x border-primary/20 pointer-events-none" />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 h-12 w-28 rounded-t-lg border-t border-x border-primary/20 pointer-events-none" />

                {/* Tactical 4-3-3 Spot Silhouettes */}
                <div className="relative h-full flex flex-col justify-between py-2 text-[10px] font-bold text-foreground">
                  {/* Forwards */}
                  <div className="flex justify-around items-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">LW</div>
                      <span className="text-[9px] text-muted-foreground">Winger</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">ST</div>
                      <span className="text-[9px] text-muted-foreground">Striker</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">RW</div>
                      <span className="text-[9px] text-muted-foreground">Winger</span>
                    </div>
                  </div>

                  {/* Midfielders */}
                  <div className="flex justify-around items-center px-4">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">LCM</div>
                      <span className="text-[9px] text-muted-foreground">Midfield</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">CDM</div>
                      <span className="text-[9px] text-muted-foreground">Holding</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">RCM</div>
                      <span className="text-[9px] text-muted-foreground">Midfield</span>
                    </div>
                  </div>

                  {/* Defenders */}
                  <div className="flex justify-around items-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">LB</div>
                      <span className="text-[9px] text-muted-foreground">Fullback</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">CB</div>
                      <span className="text-[9px] text-muted-foreground">Center</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">CB</div>
                      <span className="text-[9px] text-muted-foreground">Center</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated border border-border text-foreground shadow-md">RB</div>
                      <span className="text-[9px] text-muted-foreground">Fullback</span>
                    </div>
                  </div>

                  {/* Goalkeeper */}
                  <div className="flex justify-center items-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-warning text-black font-extrabold shadow-md">GK</div>
                      <span className="text-[9px] text-muted-foreground">Keeper</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tactical Status Pill */}
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  Formation 4-3-3 (Attack)
                </span>
                <span>Tactical Sandbox</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
