"use client";

import React, { useState, useRef, useEffect } from "react";
import { useTranslation, SUPPORTED_LOCALES, LOCALE_CONFIGS } from "@/lib/i18n";
import { LocaleFlag } from "../icons/LocaleFlag";

export function LanguageSelector() {
  const { locale, setLocale } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const currentConfig = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.en;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground bg-surface-elevated/80 hover:bg-surface-elevated border border-border/80 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`Select Language (Current: ${currentConfig.nativeLabel})`}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <LocaleFlag locale={locale} size="sm" />
        <span className="uppercase tracking-wider font-mono text-[11px] text-foreground">
          {currentConfig.code}
        </span>
        <svg
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Available Languages"
          className="absolute right-0 mt-1.5 w-44 rounded-xl bg-surface-elevated border border-border shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50">
            Language / Dil
          </div>
          {SUPPORTED_LOCALES.map((loc) => {
            const cfg = LOCALE_CONFIGS[loc];
            const isSelected = loc === locale;
            return (
              <button
                key={loc}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setLocale(loc);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors text-left ${
                  isSelected
                    ? "bg-primary/10 text-primary font-bold"
                    : "text-foreground hover:bg-surface-hover"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <LocaleFlag locale={loc} size="sm" />
                  <span className="font-medium">{cfg.nativeLabel}</span>
                </div>
                {isSelected && (
                  <svg
                    className="h-3.5 w-3.5 text-primary shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
