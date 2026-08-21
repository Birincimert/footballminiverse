"use client";

import React from "react";
import type { ClueItem } from "../domain/types";
import { useTranslation } from "@/lib/i18n";

interface ClueBoardProps {
  clues: ClueItem[];
}

export function ClueBoard({ clues }: ClueBoardProps) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="clues-heading" className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 id="clues-heading" className="text-base font-bold text-foreground flex items-center gap-2">
            <span>💡</span>
            <span>{t("game.guessThePlayer.clues.title")}</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("game.guessThePlayer.clues.subtitle")}
          </p>
        </div>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-surface-elevated border border-border text-muted-foreground">
          {clues.filter((c) => c.isUnlocked).length} / {clues.length} {t("game.guessThePlayer.clues.unlocked")}
        </span>
      </div>

      {/* Clues Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {clues.map((clue, index) => {
          const isUnlocked = clue.isUnlocked;

          return (
            <div
              key={clue.id || index}
              className={`relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-300 ${
                isUnlocked
                  ? "bg-surface border-border/80 hover:border-primary/40 hover:bg-surface-elevated shadow-xs animate-clue-reveal"
                  : "bg-surface/40 border-border/40 text-muted-foreground/60 select-none"
              }`}
              style={{
                animationDelay: isUnlocked ? `${index * 60}ms` : undefined,
              }}
            >
              {/* Top Header of Clue Card */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border text-sm font-bold ${
                      isUnlocked
                        ? "bg-surface-elevated border-border text-primary"
                        : "bg-surface/60 border-border/40 text-muted-foreground/40"
                    }`}
                  >
                    {isUnlocked ? clue.badgeIcon || "🔍" : "🔒"}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {t(clue.titleKey)}
                  </span>
                </div>

                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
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
              <div className="mt-1">
                {isUnlocked ? (
                  <>
                    <p className="text-sm sm:text-base font-bold text-foreground leading-snug">
                      {clue.label}
                    </p>
                    {clue.sublabel && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {clue.sublabel}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="py-2">
                    <p className="text-xs font-medium text-muted-foreground/60 italic">
                      {t("game.guessThePlayer.clues.lockedDesc")}
                    </p>
                    <div className="mt-2 h-2 w-3/4 rounded-full bg-surface-elevated/80 animate-pulse" />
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
