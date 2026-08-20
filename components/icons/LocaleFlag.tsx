"use client";

import React from "react";
import type { Locale } from "@/lib/i18n";

interface LocaleFlagProps {
  locale: Locale;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "w-4 h-3",
  md: "w-5 h-3.5",
  lg: "w-6 h-4",
};

/**
 * Deterministic Vector SVG Flags for Supported Locales.
 * Renders identically across Windows, macOS, Linux, Android, iOS without emoji font dependencies.
 */
export function LocaleFlag({ locale, className = "", size = "md" }: LocaleFlagProps) {
  const sizeClass = sizeClasses[size];

  switch (locale) {
    case "en":
      // United Kingdom / Union Jack (GB)
      return (
        <svg
          viewBox="0 0 60 30"
          className={`shrink-0 rounded-xs overflow-hidden shadow-xs border border-border/40 ${sizeClass} ${className}`}
          aria-hidden="true"
        >
          <clipPath id="uk-clip">
            <path d="M0,0 v30 h60 v-30 z" />
          </clipPath>
          <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
          <path
            d="M0,0 L60,30 M60,0 L0,30"
            clipPath="url(#uk-clip)"
            stroke="#C8102E"
            strokeWidth="4"
          />
          <path
            d="M0,0 L30,15 M60,0 L30,15 M0,30 L30,15 M60,30 L30,15"
            stroke="#C8102E"
            strokeWidth="2"
          />
          <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
          <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
        </svg>
      );

    case "tr":
      // Turkey / Türkiye (TR)
      return (
        <svg
          viewBox="0 0 1200 800"
          className={`shrink-0 rounded-xs overflow-hidden shadow-xs border border-border/40 ${sizeClass} ${className}`}
          aria-hidden="true"
        >
          <rect width="1200" height="800" fill="#E30A17" />
          <circle cx="425" cy="400" r="200" fill="#ffffff" />
          <circle cx="475" cy="400" r="160" fill="#E30A17" />
          <polygon
            points="583.33,400 706.84,440.13 659.83,319.87 659.83,480.13 706.84,359.87"
            fill="#ffffff"
          />
        </svg>
      );

    case "es":
      // Spain (ES)
      return (
        <svg
          viewBox="0 0 750 500"
          className={`shrink-0 rounded-xs overflow-hidden shadow-xs border border-border/40 ${sizeClass} ${className}`}
          aria-hidden="true"
        >
          <rect width="750" height="500" fill="#AA151B" />
          <rect y="125" width="750" height="250" fill="#F1BF00" />
          {/* Subtle simplified royal crest silhouette */}
          <circle cx="220" cy="250" r="40" fill="#AA151B" opacity="0.85" />
          <rect x="205" y="230" width="30" height="40" rx="4" fill="#F1BF00" />
        </svg>
      );

    case "fr":
      // France (FR)
      return (
        <svg
          viewBox="0 0 900 600"
          className={`shrink-0 rounded-xs overflow-hidden shadow-xs border border-border/40 ${sizeClass} ${className}`}
          aria-hidden="true"
        >
          <rect width="300" height="600" fill="#002395" />
          <rect x="300" width="300" height="600" fill="#ffffff" />
          <rect x="600" width="300" height="600" fill="#ED2939" />
        </svg>
      );

    case "it":
      // Italy (IT)
      return (
        <svg
          viewBox="0 0 900 600"
          className={`shrink-0 rounded-xs overflow-hidden shadow-xs border border-border/40 ${sizeClass} ${className}`}
          aria-hidden="true"
        >
          <rect width="300" height="600" fill="#009246" />
          <rect x="300" width="300" height="600" fill="#ffffff" />
          <rect x="600" width="300" height="600" fill="#CE2B37" />
        </svg>
      );

    default:
      return (
        <div className={`shrink-0 rounded-xs bg-surface-elevated flex items-center justify-center font-mono font-bold text-[9px] uppercase ${sizeClass} ${className}`}>
          {locale}
        </div>
      );
  }
}
