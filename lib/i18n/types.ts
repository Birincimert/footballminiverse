/**
 * FootballMiniverse Static Localization Types
 * Following docs/handbook/12_LOCALIZATION.md
 */

export type Locale = "en" | "tr" | "es" | "fr" | "it";

export const SUPPORTED_LOCALES: readonly Locale[] = ["en", "tr", "es", "fr", "it"] as const;

export const DEFAULT_LOCALE: Locale = "en";

export interface LocaleMetadata {
  code: Locale;
  label: string;
  nativeLabel: string;
  flagEmoji: string;
}

export const LOCALE_CONFIGS: Record<Locale, LocaleMetadata> = {
  en: { code: "en", label: "English", nativeLabel: "English", flagEmoji: "🇬🇧" },
  tr: { code: "tr", label: "Turkish", nativeLabel: "Türkçe", flagEmoji: "🇹🇷" },
  es: { code: "es", label: "Spanish", nativeLabel: "Español", flagEmoji: "🇪🇸" },
  fr: { code: "fr", label: "French", nativeLabel: "Français", flagEmoji: "🇫🇷" },
  it: { code: "it", label: "Italian", nativeLabel: "Italiano", flagEmoji: "🇮🇹" },
};

export type TranslationParams = Record<string, string | number | undefined | null>;

export interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: TranslationParams) => string;
  locales: typeof LOCALE_CONFIGS;
}
