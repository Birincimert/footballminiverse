"use client";

import React from "react";
import type { ClueItem } from "../domain/types";
import { ClubCrest, CountryFlag } from "@/components/football";
import { useTranslation } from "@/lib/i18n";

interface ClueBoardProps {
  clues: ClueItem[];
}

export function ClueBoard({ clues }: ClueBoardProps) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="clues-heading" className="mb-4 sm:mb-5">
      <div className="flex items-center justify-between mb-2 sm:mb-2.5">
        <h2 id="clues-heading" className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
          <span>💡</span>
          <span>{t("game.guessThePlayer.clues.title")}</span>
        </h2>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-elevated border border-border text-muted-foreground">
          {clues.filter((c) => c.isUnlocked).length} / {clues.length} {t("game.guessThePlayer.clues.unlocked")}
        </span>
      </div>

      {/* Compact 3-column desktop / 2-column mobile grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-2.5">
        {clues.map((clue, index) => {
          const isUnlocked = clue.isUnlocked;

          return (
            <div
              key={clue.id || index}
              className={`relative flex flex-col justify-between rounded-xl border p-2.5 sm:p-3 transition-all duration-300 min-h-[82px] sm:min-h-[92px] ${
                isUnlocked
                  ? "bg-surface border-border/80 hover:border-primary/40 hover:bg-surface-elevated shadow-xs animate-clue-reveal"
                  : "bg-surface/40 border-dashed border-border/40 text-muted-foreground/60 select-none"
              }`}
              style={{
                animationDelay: isUnlocked ? `${index * 50}ms` : undefined,
              }}
            >
              {/* Top Row: Category Title & Unlocked/Locked Pill */}
              <div className="flex items-center justify-between gap-1.5 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs shrink-0" aria-hidden="true">
                    {isUnlocked ? clue.badgeIcon || "🔍" : "🔒"}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                    {t(clue.titleKey)}
                  </span>
                </div>

                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm border shrink-0 ${
                    isUnlocked
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-surface-elevated/40 text-muted-foreground/50 border-border/40"
                  }`}
                >
                  {isUnlocked
                    ? t("game.guessThePlayer.clues.unlocked")
                    : t("game.guessThePlayer.clues.locked")}
                </span>
              </div>

              {/* Clue Content */}
              <div>
                {isUnlocked ? (
                  <div className="flex items-center gap-2">
                    {/* Visual Asset if Current Club or Nationality */}
                    {clue.type === "CURRENT_CLUB" && clue.metadata?.currentClubId && (
                      <ClubCrest
                        clubId={clue.metadata.currentClubId as string}
                        name={clue.label}
                        size="xs"
                        className="h-5 w-5 shrink-0 object-contain"
                      />
                    )}
                    {clue.type === "NATIONALITY" && clue.metadata?.countryCode && (
                      <CountryFlag
                        countryCode={clue.metadata.countryCode as string}
                        flagEmoji={clue.metadata.flagEmoji as string}
                        name={clue.label}
                        size="xs"
                        className="h-3.5 w-5 shrink-0"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-foreground leading-snug truncate" title={clue.label}>
                        {clue.label}
                      </p>
                      {clue.sublabel && (
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                          {clue.sublabel}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-1">
                    <p className="text-[11px] font-medium text-muted-foreground/50 italic">
                      {t("game.guessThePlayer.clues.lockedDesc")}
                    </p>
                    <div className="mt-1.5 h-1.5 w-2/3 rounded-full bg-surface-elevated/60 animate-pulse" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
