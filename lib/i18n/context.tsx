"use client";

import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Locale, TranslationParams, I18nContextValue } from "./types";
import { DEFAULT_LOCALE, LOCALE_CONFIGS, SUPPORTED_LOCALES } from "./types";
import en from "./dictionaries/en.json";
import tr from "./dictionaries/tr.json";
import es from "./dictionaries/es.json";
import fr from "./dictionaries/fr.json";
import it from "./dictionaries/it.json";

const dictionaries: Record<Locale, Record<string, unknown>> = {
  en,
  tr,
  es,
  fr,
  it,
};

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = "fm_locale";

/**
 * Resolves a nested dot-separated key from a dictionary object.
 */
function getNestedValue(obj: Record<string, unknown>, path: string): string | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const keys = path.split(".");
  let current: unknown = obj;
  for (const k of keys) {
    if (current && typeof current === "object" && k in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[k];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

/**
 * Replaces `{paramName}` placeholders with corresponding param values.
 */
function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, match) => {
    const val = params[match];
    return val !== undefined && val !== null ? String(val) : `{${match}}`;
  });
}

function getInitialLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (stored && SUPPORTED_LOCALES.includes(stored)) {
      return stored;
    }
    const browserLang = navigator.language?.split("-")[0]?.toLowerCase() as Locale;
    if (SUPPORTED_LOCALES.includes(browserLang)) {
      return browserLang;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_LOCALE;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  // Sync client-side saved/preferred locale on mount to prevent SSR hydration mismatch (error #418)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (stored && SUPPORTED_LOCALES.includes(stored)) {
        setLocaleState(stored);
        document.documentElement.lang = stored;
        return;
      }
      const browserLang = navigator.language?.split("-")[0]?.toLowerCase() as Locale;
      if (SUPPORTED_LOCALES.includes(browserLang)) {
        setLocaleState(browserLang);
        document.documentElement.lang = browserLang;
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    if (!SUPPORTED_LOCALES.includes(newLocale)) return;
    setLocaleState(newLocale);
    try {
      localStorage.setItem(STORAGE_KEY, newLocale);
      if (typeof document !== "undefined") {
        document.documentElement.lang = newLocale;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams): string => {
      // 1. Try active locale
      const activeDict = dictionaries[locale] || dictionaries[DEFAULT_LOCALE];
      let value = getNestedValue(activeDict, key);

      // 2. Fallback to English source-of-truth if key not translated
      if (value === undefined && locale !== DEFAULT_LOCALE) {
        value = getNestedValue(dictionaries[DEFAULT_LOCALE], key);
      }

      // 3. Fallback to key itself if not found anywhere
      if (value === undefined) {
        return key;
      }

      return interpolate(value, params);
    },
    [locale]
  );

  const contextValue = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t,
      locales: LOCALE_CONFIGS,
    }),
    [locale, setLocale, t]
  );

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
      t: (key: string, params?: TranslationParams) => {
        const value = getNestedValue(dictionaries[DEFAULT_LOCALE], key) || key;
        return interpolate(value, params);
      },
      locales: LOCALE_CONFIGS,
    };
  }
  return ctx;
}
