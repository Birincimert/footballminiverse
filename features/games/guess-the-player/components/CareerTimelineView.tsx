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
    <section aria-labelledby="career-heading" className="mb-6 rounded-2xl border border-border bg-surface/70 p-4 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 id="career-heading" className="text-base font-bold text-foreground flex items-center gap-2">
            <span>🗺️</span>
            <span>{t("game.guessThePlayer.career.title")}</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("game.guessThePlayer.career.subtitle")}
          </p>
        </div>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-surface-elevated border border-border text-muted-foreground">
          {careerPath.filter((c) => !c.isHidden).length} / {careerPath.length} {t("game.guessThePlayer.clues.unlocked")}
        </span>
      </div>

      {/* Horizontal / Wrapped Scroll Timeline */}
      <div className="relative">
        <ol className="flex flex-wrap items-center gap-3 sm:gap-4 py-2">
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
              <li key={step.stepIndex || index} className="flex items-center gap-2 sm:gap-3">
                {/* Career Node Card */}
                <div
                  className={`group relative flex items-center gap-3 rounded-xl border p-3 transition-all duration-300 ${
                    !isHidden
                      ? "bg-surface-elevated border-border/80 hover:border-primary/40 hover:bg-surface-overlay shadow-xs animate-career-reveal"
                      : "bg-surface/50 border-dashed border-border-muted/60 text-muted-foreground/50 select-none"
                  }`}
                  style={{
                    animationDelay: !isHidden ? `${index * 80}ms` : undefined,
                  }}
                >
                  {/* Step Number Badge */}
                  <span className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full bg-surface-overlay border border-border text-[10px] font-bold text-muted-foreground">
                    {step.stepIndex}
                  </span>

                  {/* Club Badge */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface border border-border/60 p-1">
                    {!isHidden ? (
                      <ClubCrest
                        clubId={step.clubId}
                        name={step.clubName}
                        size="sm"
                        className="h-8 w-8 object-contain"
                      />
                    ) : (
                      <span className="text-xs font-bold text-muted-foreground/40">???</span>
                    )}
                  </div>

                  {/* Club Info */}
                  <div className="min-w-[100px] max-w-[150px]">
                    {!isHidden ? (
                      <>
                        <h4 className="text-xs sm:text-sm font-bold text-foreground truncate" title={step.clubName}>
                          {step.clubShortName || step.clubName}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] font-medium text-muted-foreground truncate">
                            {years}
                          </span>
                          {step.isCurrent && (
                            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
                              ● {t("game.guessThePlayer.career.present")}
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-muted-foreground/60 italic">
                          {t("game.guessThePlayer.career.hiddenClub")}
                        </p>
                        <span className="text-[10px] text-muted-foreground/40">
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
                      className="h-4 w-4"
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
