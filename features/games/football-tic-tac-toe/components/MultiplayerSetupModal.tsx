"use client";

import React, { useState } from "react";
import type {
  LocalMultiplayerSetupConfig,
  MultiplayerCustomUnit,
  MultiplayerDurationPreset,
} from "../domain/types";
import { resolveTurnDurationSeconds, sanitizeTeamName } from "../domain/rules";
import { useTranslation } from "@/lib/i18n";

interface MultiplayerSetupModalProps {
  isOpen: boolean;
  initialConfig: LocalMultiplayerSetupConfig;
  onStartMatch: (config: LocalMultiplayerSetupConfig) => void;
  onClose: () => void;
}

export function MultiplayerSetupModal({
  isOpen,
  initialConfig,
  onStartMatch,
  onClose,
}: MultiplayerSetupModalProps) {
  const { t } = useTranslation();
  const [blueTeamName, setBlueTeamName] = useState(initialConfig.blueTeamName);
  const [redTeamName, setRedTeamName] = useState(initialConfig.redTeamName);
  const [preset, setPreset] = useState<MultiplayerDurationPreset>(initialConfig.durationPreset);
  const [customValue, setCustomValue] = useState<string>(
    String(initialConfig.customDurationValue || 45)
  );
  const [customUnit, setCustomUnit] = useState<MultiplayerCustomUnit>(
    initialConfig.customDurationUnit || "seconds"
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericCustom = Number(customValue) || 30;
    const resolvedSeconds = resolveTurnDurationSeconds(preset, numericCustom, customUnit);

    onStartMatch({
      blueTeamName: sanitizeTeamName(
        blueTeamName,
        t("game.ticTacToe.multiplayer.blueTeamDefault")
      ),
      redTeamName: sanitizeTeamName(
        redTeamName,
        t("game.ticTacToe.multiplayer.redTeamDefault")
      ),
      durationPreset: preset,
      customDurationValue: numericCustom,
      customDurationUnit: customUnit,
      turnDurationSeconds: resolvedSeconds,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="multiplayer-setup-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl sm:rounded-3xl border border-border bg-surface-elevated shadow-2xl shadow-black/60 p-5 sm:p-6 animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2
              id="multiplayer-setup-title"
              className="text-lg sm:text-xl font-black text-foreground tracking-tight"
            >
              👥 {t("game.ticTacToe.multiplayer.setupTitle")}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("game.ticTacToe.multiplayer.setupSubtitle")}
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Blue Team Name */}
          <div>
            <label
              htmlFor="blue-team-input"
              className="block text-xs font-extrabold uppercase tracking-wider text-sky-400 mb-1.5"
            >
              🔵 {t("game.ticTacToe.multiplayer.blueTeamLabel")}
            </label>
            <input
              id="blue-team-input"
              type="text"
              maxLength={24}
              value={blueTeamName}
              onChange={(e) => setBlueTeamName(e.target.value)}
              placeholder={t("game.ticTacToe.multiplayer.blueTeamDefault")}
              className="w-full px-3.5 py-2.5 text-sm bg-background border border-sky-500/40 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Red Team Name */}
          <div>
            <label
              htmlFor="red-team-input"
              className="block text-xs font-extrabold uppercase tracking-wider text-rose-400 mb-1.5"
            >
              🔴 {t("game.ticTacToe.multiplayer.redTeamLabel")}
            </label>
            <input
              id="red-team-input"
              type="text"
              maxLength={24}
              value={redTeamName}
              onChange={(e) => setRedTeamName(e.target.value)}
              placeholder={t("game.ticTacToe.multiplayer.redTeamDefault")}
              className="w-full px-3.5 py-2.5 text-sm bg-background border border-rose-500/40 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Turn Duration Selector */}
          <div>
            <span className="block text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-1.5">
              ⏱️ {t("game.ticTacToe.multiplayer.turnDurationLabel")}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {([15, 30, 60, "custom"] as const).map((opt) => {
                const isSelected = preset === opt;
                const label =
                  opt === 15
                    ? t("game.ticTacToe.multiplayer.preset15s")
                    : opt === 30
                    ? t("game.ticTacToe.multiplayer.preset30s")
                    : opt === 60
                    ? t("game.ticTacToe.multiplayer.preset60s")
                    : t("game.ticTacToe.multiplayer.presetCustom");
                return (
                  <button
                    key={String(opt)}
                    type="button"
                    onClick={() => setPreset(opt)}
                    className={`py-2 px-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-surface text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {preset === "custom" && (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  aria-label={t("game.ticTacToe.multiplayer.customValueLabel")}
                  className="w-24 px-3 py-2 text-sm font-mono font-bold bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="inline-flex rounded-xl p-1 bg-surface border border-border">
                  <button
                    type="button"
                    onClick={() => setCustomUnit("seconds")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      customUnit === "seconds"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t("game.ticTacToe.multiplayer.unitSeconds")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomUnit("minutes")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      customUnit === "minutes"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t("game.ticTacToe.multiplayer.unitMinutes")}
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 w-full h-11 inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-xs sm:text-sm shadow-lg shadow-primary/25 hover:brightness-110 transition-all cursor-pointer active:scale-98"
          >
            {t("game.ticTacToe.multiplayer.startMatch")} &rarr;
          </button>
        </form>
      </div>
    </div>
  );
}
