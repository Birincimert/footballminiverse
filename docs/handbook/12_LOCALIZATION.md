# 12. Static Localization Architecture (i18n)

## 1. Overview & Principles

FootballMiniverse implements a lightweight, zero-dependency, compile-time type-safe static localization architecture.

### Key Rules
1. **English (`en`) is the Authoritative Source of Truth**: All translation keys, structural shapes, and parameter templates originate in `lib/i18n/dictionaries/en.json`.
2. **Canonical Football Entities are NOT Translated**:
   - Player names (e.g. *Lionel Messi*, *Wesley Sneijder*, *Arda Güler*)
   - Club names (e.g. *Real Madrid*, *Galatasaray*, *FC Barcelona*)
   - Competition / League names (e.g. *Premier League*, *LaLiga*, *Serie A*)
   - Canonical country names in domain queries
3. **Semantic Error Codes from Core Layers**: Domain and Application layers (`TicTacToeValidator`, `TicTacToeQueryService`) return structured semantic error codes and interpolation payloads (`code`, `params`). The Presentation layer resolves these codes into localized messages using `t()`.
4. **Key Parity Enforcement**: Automated CI tests (`tests/localization/i18n-parity.test.ts`) enforce 100% key parity and placeholder matching between English and all target language dictionaries.

---

## 2. Supported Languages

| Code | Language | Native Label | Flag Emoji | Status |
|:---:|:---|:---|:---:|:---:|
| `en` | English | English | 🇬🇧 | **Source of Truth** |
| `tr` | Turkish | Türkçe | 🇹🇷 | Active |
| `es` | Spanish | Español | 🇪🇸 | Active |
| `fr` | French | Français | 🇫🇷 | Active |
| `it` | Italian | Italiano | 🇮🇹 | Active |

### Future Expansion Roadmap
- Portuguese (`pt` 🇵🇹/🇧🇷)
- German (`de` 🇩🇪)
- Arabic (`ar` 🇸🇦)
- Russian (`ru` 🇷🇺)
- Simplified Chinese (`zh` 🇨🇳)
- Hindi (`hi` 🇮🇳)

---

## 3. Directory Layout

```
lib/i18n/
├── types.ts                   # Locale types, configs, and translation contracts
├── context.tsx                # Client context provider & useTranslation hook
├── index.ts                   # Module barrel export
└── dictionaries/
    ├── en.json                # Source of truth dictionary
    ├── tr.json                # Turkish dictionary
    ├── es.json                # Spanish dictionary
    ├── fr.json                # French dictionary
    └── it.json                # Italian dictionary
```

---

## 4. Usage in Components

```tsx
"use client";

import { useTranslation } from "@/lib/i18n";

export function ExampleComponent() {
  const { t, locale, setLocale } = useTranslation();

  return (
    <div>
      <h1>{t("game.ticTacToe.title")}</h1>
      <p>{t("game.ticTacToe.clue.fallback", { row: "Real Madrid", col: "Brazil" })}</p>
    </div>
  );
}
```

---

## 5. Semantic Validation Error Codes

Domain services emit structured codes and parameter payloads:

| Code | English Template | Turkish Template |
|:---|:---|:---|
| `MOVE_VALID` | `Brilliant! {player} fits perfectly!` | `Harika! {player} mükemmel uydu!` |
| `PLAYER_NOT_AT_CLUB` | `{player} did not play for {club}.` | `{player}, {club} kulübünde oynamadı.` |
| `PLAYER_NOT_NATIONALITY` | `{player} does not represent {nationality}.` | `{player}, {nationality} vatandaşı değil.` |
| `PLAYER_NOT_IN_COMPETITION` | `{player} never played in {competition}.` | `{player}, {competition} liginde hiç oynamadı.` |
| `CELL_ALREADY_OCCUPIED` | `Cell is already claimed by {player}.` | `Hücre zaten {player} tarafından dolduruldu.` |
| `DUPLICATE_PLAYER` | `{player} is already placed on the board.` | `{player} zaten tahtada kullanıldı.` |
| `INVALID_COORDINATES` | `Invalid cell coordinates.` | `Geçersiz hücre koordinatları.` |

---

## 6. Automated Parity Testing

Every CI run executes `tests/localization/i18n-parity.test.ts`, verifying:
1. All keys defined in `en.json` exist in `tr.json`, `es.json`, `fr.json`, and `it.json`.
2. No extra, undefined keys exist in target dictionaries.
3. Every parameter placeholder `{param}` matches exactly across all language dictionaries.
