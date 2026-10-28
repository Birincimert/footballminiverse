"use client";

import React, { useState, useMemo } from "react";
import type { CustomCategoryKey, CustomValidationErrorCode } from "../domain/types";
import {
  CUSTOM_CRITERIA_CATEGORIES,
  getDefaultCustomCriteriaIds,
  validateCustomCriteriaSelection,
} from "../domain/criteria-pools";
import { ClubCrest, CompetitionBadge, CountryFlag } from "../../../../components/football";
import { useTranslation } from "@/lib/i18n";

interface CustomModeModalProps {
  isOpen: boolean;
  enabledCriteriaIds: string[];
  serverErrorCode?: CustomValidationErrorCode | null;
  onSaveAndPlay: (criteriaIds: string[]) => void;
  onClose: () => void;
}

export function CustomModeModal({
  isOpen,
  enabledCriteriaIds,
  serverErrorCode,
  onSaveAndPlay,
  onClose,
}: CustomModeModalProps) {
  const { t } = useTranslation();
  const [draftIds, setDraftIds] = useState<Set<string>>(() => new Set(enabledCriteriaIds));
  const [expandedCategories, setExpandedCategories] = useState<Set<CustomCategoryKey>>(
    () => new Set<CustomCategoryKey>(["CLUBS", "DOMESTIC_LEAGUES"])
  );

  const draftArray = useMemo(() => Array.from(draftIds), [draftIds]);
  const validation = useMemo(() => validateCustomCriteriaSelection(draftArray), [draftArray]);

  if (!isOpen) return null;

  const toggleCriterion = (id: string) => {
    setDraftIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleCategoryAll = (categoryIds: string[], shouldEnable: boolean) => {
    setDraftIds((prev) => {
      const next = new Set(prev);
      for (const id of categoryIds) {
        if (shouldEnable) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  };

  const toggleExpandCategory = (key: CustomCategoryKey) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleResetDefaults = () => {
    setDraftIds(new Set(getDefaultCustomCriteriaIds()));
  };

  const handleSave = () => {
    if (!validation.isValid) return;
    onSaveAndPlay(draftArray);
  };

  const resolveErrorText = (code?: CustomValidationErrorCode | null): string | null => {
    if (!code) return null;
    if (code === "MIN_SIX_CRITERIA") return t("game.ticTacToe.custom.errors.minSix");
    if (code === "NATIONALITY_ONLY_INVALID")
      return t("game.ticTacToe.custom.errors.nationalityOnly");
    if (code === "INSUFFICIENT_NON_NATIONALITY_CRITERIA")
      return t("game.ticTacToe.custom.errors.insufficientNonNat");
    if (code === "UNSOLVABLE_COMBINATION")
      return t("game.ticTacToe.custom.errors.unsolvable");
    return null;
  };

  const activeErrorText = resolveErrorText(validation.errorCode || serverErrorCode);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-mode-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl sm:rounded-3xl border border-border bg-surface-elevated shadow-2xl shadow-black/60 flex flex-col max-h-[90vh] overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border/80 bg-surface/90 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary border border-primary/30 text-sm">
                ⚙️
              </span>
              <h2
                id="custom-mode-modal-title"
                className="text-lg sm:text-xl font-black text-foreground tracking-tight"
              >
                {t("game.ticTacToe.custom.modalTitle")}
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t("game.ticTacToe.custom.modalSubtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
            aria-label={t("game.ticTacToe.actions.dismiss")}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Status & Validation Bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-surface/70 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-primary tabular-nums">
            {t("game.ticTacToe.custom.selectedCount", { count: draftIds.size })}
          </span>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="text-xs font-bold text-muted-foreground hover:text-foreground underline underline-offset-2 cursor-pointer"
          >
            {t("game.ticTacToe.custom.resetDefaults")}
          </button>
        </div>

        {activeErrorText && (
          <div
            role="alert"
            className="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs font-bold flex items-center gap-2"
          >
            <span>⚠️</span>
            <span>{activeErrorText}</span>
          </div>
        )}

        {/* Categories List */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3">
          {CUSTOM_CRITERIA_CATEGORIES.map((cat) => {
            const catItemIds = cat.criteria.map((c) => c.id);
            const selectedInCat = catItemIds.filter((id) => draftIds.has(id)).length;
            const allSelected = selectedInCat === catItemIds.length && catItemIds.length > 0;
            const someSelected = selectedInCat > 0 && !allSelected;
            const isExpanded = expandedCategories.has(cat.key);

            return (
              <div
                key={cat.key}
                className="rounded-xl sm:rounded-2xl border border-border/80 bg-surface/60 overflow-hidden"
              >
                {/* Category Header Row */}
                <div className="p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2 bg-surface/90">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someSelected;
                      }}
                      onChange={(e) => toggleCategoryAll(catItemIds, e.target.checked)}
                      aria-label={t(cat.labelKey)}
                      className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-foreground">
                          {t(cat.labelKey)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-surface-elevated text-primary border border-border tabular-nums">
                          {selectedInCat} / {catItemIds.length}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {t(cat.descriptionKey)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCategoryAll(catItemIds, !allSelected)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-elevated hover:bg-surface text-muted-foreground hover:text-foreground border border-border transition-colors cursor-pointer"
                    >
                      {allSelected
                        ? t("game.ticTacToe.custom.deselectAll")
                        : t("game.ticTacToe.custom.selectAll")}
                    </button>
                    {catItemIds.length > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleExpandCategory(cat.key)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-elevated hover:bg-surface text-primary border border-border transition-colors cursor-pointer"
                      >
                        {isExpanded
                          ? t("game.ticTacToe.custom.hideItems", { count: catItemIds.length })
                          : t("game.ticTacToe.custom.showItems", { count: catItemIds.length })}
                      </button>
                    )}
                  </div>
                </div>

                {/* Individual Criteria Grid */}
                {(isExpanded || catItemIds.length === 1) && (
                  <div className="p-3 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 bg-background/40">
                    {cat.criteria.map((criterion) => {
                      const isChecked = draftIds.has(criterion.id);
                      return (
                        <button
                          key={criterion.id}
                          type="button"
                          onClick={() => toggleCriterion(criterion.id)}
                          aria-pressed={isChecked}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                            isChecked
                              ? "bg-primary/15 border-primary/50 text-foreground shadow-2xs"
                              : "bg-surface/40 border-border/60 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] shrink-0 ${
                              isChecked
                                ? "bg-primary border-primary text-primary-foreground font-black"
                                : "border-border bg-background"
                            }`}
                          >
                            {isChecked ? "✓" : ""}
                          </span>
                          {criterion.type === "CLUB" ? (
                            <ClubCrest clubId={criterion.value} name={criterion.label} size="xs" />
                          ) : criterion.type === "NATIONALITY" ? (
                            <CountryFlag
                              countryCode={criterion.metadata?.countryCode || criterion.value}
                              flagEmoji={criterion.badgeIcon}
                              name={criterion.label}
                              size="xs"
                              className="rounded-xs"
                            />
                          ) : (
                            <CompetitionBadge
                              competitionId={criterion.value}
                              name={criterion.label}
                              size="xs"
                            />
                          )}
                          <span className="truncate">{criterion.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-border/80 bg-surface/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-[11px] text-muted-foreground">
            {t("game.ticTacToe.custom.newGameNotice")}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-xl bg-surface border border-border text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {t("game.ticTacToe.actions.dismiss")}
            </button>
            <button
              type="button"
              disabled={!validation.isValid}
              onClick={handleSave}
              className="px-5 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-lg shadow-primary/25 hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer active:scale-98"
            >
              {t("game.ticTacToe.custom.saveAndPlay")} &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
