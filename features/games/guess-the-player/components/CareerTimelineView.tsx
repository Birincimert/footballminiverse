"use client";

import React from "react";
import type { CareerPathClubStep } from "../domain/types";
import { ClubCrest } from "@/components/football";
import { useTranslation } from "@/lib/i18n";

interface CareerTimelineViewProps {
  careerPath: CareerPathClubStep[];
  isGameOver?: boolean;
}

export function CareerTimelineView({ careerPath, isGameOver }: CareerTimelineViewProps) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="career-heading" className="mb-4 rounded-xl border border-border bg-surface/80 p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
        <h2 id="career-heading" className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
          <span>🗺️</span>
          <span>{t("game.guessThePlayer.career.title")}</span>
        </h2>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-elevated border border-border text-muted-foreground">
          {careerPath.filter((c) => !c.isHidden).length} / {careerPath.length} {t("game.guessThePlayer.clues.unlocked")}
        </span>
      </div>

      {/* Horizontal / Wrapped Scroll Timeline */}
      <div className="relative overflow-x-auto pb-1">
        <ol className="flex items-center gap-2 sm:gap-2.5 py-1 min-w-max">
          {careerPath.map((step, index) => {
            const isHidden = step.isHidden && !isGameOver;
            const isLast = index === careerPath.length - 1;
            const years =
              step.startYear && (step.endYear || step.isCurrent)
                ? `${step.startYear}–${step.isCurrent ? t("game.guessThePlayer.career.present") : step.endYear}`
                : step.startYear
                ? `${step.startYear}`
                : "";

            return (
              <li key={step.stepIndex || index} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Career Node Card */}
                <div
                  className={`group relative flex items-center gap-2 sm:gap-2.5 rounded-lg border p-2 transition-all duration-300 ${
                    !isHidden
                      ? "bg-surface-elevated border-border/80 hover:border-primary/40 hover:bg-surface-overlay shadow-xs animate-career-reveal"
                      : "bg-surface/50 border-dashed border-border-muted/60 text-muted-foreground/50 select-none"
                  }`}
                  style={{
                    animationDelay: !isHidden ? `${index * 60}ms` : undefined,
                  }}
                >
                  {/* Step Number Badge */}
                  <span className="absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-surface-overlay border border-border text-[9px] font-bold text-muted-foreground">
                    {step.stepIndex}
                  </span>

                  {/* Club Badge */}
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface border border-border/60 p-0.5">
                    {!isHidden ? (
                      <ClubCrest
                        clubId={step.clubId}
                        name={step.clubName}
                        size="xs"
                        className="h-6 w-6 object-contain"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-muted-foreground/40">?</span>
                    )}
                  </div>

                  {/* Club Info */}
                  <div className="min-w-[80px] max-w-[120px]">
                    {!isHidden ? (
                      <>
                        <h4 className="text-[11px] sm:text-xs font-bold text-foreground truncate" title={step.clubName}>
                          {step.clubShortName || step.clubName}
                        </h4>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-medium text-muted-foreground truncate">
                            {years}
                          </span>
                          {step.isCurrent && (
                            <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-wider">
                              ●
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] font-bold text-muted-foreground/50 italic">
                          {t("game.guessThePlayer.career.hiddenClub")}
                        </p>
                        <span className="text-[9px] text-muted-foreground/40">
                          {years || "••••–••••"}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Connecting Arrow (if not last step) */}
                {!isLast && (
                  <div className="text-muted-foreground/40 shrink-0" aria-hidden="true">
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
