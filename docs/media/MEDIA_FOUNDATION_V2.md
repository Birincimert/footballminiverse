# FootballMiniverse — Media Foundation V2 Specification & Architecture

## 1. Executive Summary & Vision

The **FootballMiniverse Media Foundation V2** provides a unified, legally robust, and deterministic media delivery and acquisition infrastructure across the entire platform. Every present and future minigame (Football Tic-Tac-Toe, Football Wordle, Career Path, Lineup Guess, Pack Opening, etc.) consumes the same authoritative data and media registry layer.

### Core Non-Negotiables
1. **Zero Broken Images Guarantee**: No UI component ever renders a broken image placeholder or native broken graphic. When verified real media is absent, deterministic SVG monograms, heraldic club crests, tournament badges, and ISO flag emojis are rendered seamlessly.
2. **Strict Zero-Risk Licensing Policy**: Only **CC0 1.0 Universal**, **Public Domain Mark (PDM)**, and verified governmental/sovereign public domain national symbols are permitted. All attribution-requiring (CC BY, CC BY-SA), commercial-restricted (NC), derivative-restricted (ND), editorial-only, and scraped press images are strictly rejected.
3. **Multi-Tier Resolution Contract**: Media delivery is abstracted behind the `MediaResolver`, returning a normalized `ResolvedMediaAsset` DTO regardless of whether the asset originates from Cloudflare R2, local storage, or deterministic SVGs.
4. **Canonical Database Isolation**: The 17-table PostgreSQL canonical football database (7,228,776 rows) is frozen and decoupled from external provider formats. Media metadata is maintained in `MediaAsset` records and cryptographic manifest indexes.

---

## 2. Media Architecture & Layered Design

```mermaid
graph TD
    subgraph Presentation Layer
        PA[PlayerAvatar Component]
        CC[ClubCrest Component]
        CB[CompetitionBadge Component]
        CF[CountryFlag Component]
    end

    subgraph Application Layer
        MR[MediaResolver Service]
        MAS[MediaAcquisitionService]
        PQS[FootballPlayerSearchService]
    end

    subgraph Domain Layer
        MAV[MediaAsset Entity & DTOs]
        VO[MediaProvenanceRecord & LicenseInfo]
        PContracts[Storage, Downloader, Processor Contracts]
    end

    subgraph Infrastructure Layer
        R2[R2AssetStorage / SigV4 S3]
        LocalStore[LocalFileAssetStorage]
        Manifest[JsonManifestMediaRegistry]
        Downloader[SafeMediaDownloader]
        SharpProc[SharpMediaProcessor / WebP]
        LicenseVer[StrictLicenseVerifier]
        IdentMatch[MediaIdentityMatcher]
        PG[(PostgreSQL MediaAsset Table)]
    end

    PA --> MR
    CC --> MR
    CB --> MR
    CF --> MR

    MR --> Manifest
    MR --> PG
    MR --> R2
    MR --> LocalStore

    MAS --> Downloader
    MAS --> LicenseVer
    MAS --> IdentMatch
    MAS --> SharpProc
    MAS --> R2
    MAS --> Manifest
```

### Layer Responsibilities
- **Domain (`features/media/domain/`)**: Canonical value objects (`MediaProvenanceRecord`, `LicenseInfo`, `MediaAssetKind`, `ResolvedMediaAsset`), contracts (`IAssetStorage`, `IMediaDownloader`, `IMediaProcessor`, `IMediaRegistry`, `IMediaIdentityMatcher`).
- **Application (`features/media/application/`)**: `MediaResolver` (public resolution and fallback synthesis), `MediaAcquisitionService` (multi-provider search, verification, processing, and manifest registration).
- **Infrastructure (`features/media/infrastructure/`)**:
  - `storage/`: `R2AssetStorage` (AWS SDK SigV4 client for Cloudflare R2) and `LocalFileAssetStorage`.
  - `downloader/`: `SafeMediaDownloader` (SSRF prevention, magic bytes inspection, size & timeout enforcement).
  - `processor/`: `SharpMediaProcessor` (WebP multi-resolution generation: 128px, 256px, 512px).
  - `verification/`: `StrictLicenseVerifier` (CC0/PDM validation) and `MediaIdentityMatcher` (conservative token & era scoring).
  - `persistence/`: `JsonManifestMediaRegistry` with dual-write to PostgreSQL `MediaAsset`.

---

## 3. Strict Zero-Risk Legal Licensing Policy

To eliminate legal risk, all media assets acquired and ingested into FootballMiniverse must satisfy strict provenance and licensing rules:

| License Type | Permitted? | Rationale |
| :--- | :--- | :--- |
| **CC0 1.0 Universal** | ✅ **PERMITTED** | Dedicated to public domain worldwide with zero copyright restrictions. |
| **Public Domain Mark (PDM)** | ✅ **PERMITTED** | Works identified as free of known copyright restrictions. |
| **Sovereign Public Domain (Flags)** | ✅ **PERMITTED** | Official national flags of sovereign nations (unprotected by copyright). |
| **CC BY (Attribution 2.0 / 3.0 / 4.0)** | ❌ **REJECTED** | Requires continuous attribution rendering; creates compliance overhead. |
| **CC BY-SA (ShareAlike)** | ❌ **REJECTED** | Copyleft contamination risk for commercial web platforms. |
| **CC BY-NC / ND** | ❌ **REJECTED** | Commercial use and modification restrictions. |
| **Editorial / Press Scrapes** | ❌ **REJECTED** | Strict prohibition on unverified external search engine scrapes. |

### Verification Pipeline
1. Provider search query executed against Openverse API / Wikimedia Commons API.
2. Candidate license tag parsed and verified against whitelist in `StrictLicenseVerifier`.
3. Candidate text analyzed for domain contradictions, sport mismatches, and birth year / era discrepancies via `MediaIdentityMatcher`.
4. Binary downloaded via `SafeMediaDownloader`, validated with magic bytes, and checked for cryptographic SHA-256 collision.
5. Multi-resolution WebP variants generated and stored with full provenance record.

---

## 4. Multi-Resolution WebP Storage Hierarchy

Assets stored in Cloudflare R2 or local storage adhere to deterministic path conventions:

| Entity Type | Asset Kind | Deterministic Relative Path |
| :--- | :--- | :--- |
| **Player** | `PLAYER_PORTRAIT` | `football/players/{playerId}/portrait-128.webp`<br>`football/players/{playerId}/portrait-256.webp`<br>`football/players/{playerId}/portrait-512.webp` |
| **Club** | `CLUB_LOGO` | `football/clubs/{clubId}/logo-128.webp`<br>`football/clubs/{clubId}/logo-256.webp`<br>`football/clubs/{clubId}/logo-512.webp` |
| **Country** | `COUNTRY_FLAG` | `football/countries/{countryCode}/flag-128.webp`<br>`football/countries/{countryCode}/flag-256.webp` |
| **Competition** | `COMPETITION_LOGO` | `football/competitions/{competitionId}/logo-128.webp`<br>`football/competitions/{competitionId}/logo-256.webp`<br>`football/competitions/{competitionId}/logo-512.webp` |

Each asset directory contains an associated `metadata.json` capturing the full `MediaProvenanceRecord` (source URL, author, license, original SHA-256 hash, dimensions, and verification timestamp).

---

## 5. Fallback System & UI Presentation

When a real verified media asset is not yet available in the registry, the presentation layer renders deterministic, high-performance SVG visual fallbacks:

1. **`PlayerAvatar` (`components/football/PlayerAvatar.tsx`)**:
   - High-contrast athletic gradient derived deterministically from the player's name hash.
   - Dual-initial athletic typography overlaid on subtle pitch geometry SVG lines.
   - Optional sovereign country flag badge in bottom-right corner.
   - Seamless transition with shimmer skeleton during image load; instant fallback if error occurs.
2. **`ClubCrest` (`components/football/ClubCrest.tsx`)**:
   - Classic heraldic shield vector crest with custom club color palettes.
   - Distinct 2-letter club monogram with high-contrast borders.
3. **`CompetitionBadge` (`components/football/CompetitionBadge.tsx`)**:
   - Tournament trophy/shield gold or silver badge with competition initials.
4. **`CountryFlag` (`components/football/CountryFlag.tsx`)**:
   - Clean ISO country flag emoji with rounded container and accessibility label.

---

## 6. Coverage & Quality Gates

Run the following commands to inspect, verify, and audit the data and media foundation:

```bash
# Full 17-Table Canonical PostgreSQL Database Audit
npm run data:audit

# Data & Media Coverage Inventory Dashboard (Curated pools + totals)
npm run data:coverage

# Media Verification & SHA-256 Hash Integrity Check
npm run media:verify

# Multi-Provider Real Asset Acquisition CLI
npm run media:acquire -- --type curated-clubs
npm run media:acquire -- --type curated-countries
npm run media:acquire -- --type competitions

# TypeScript Strict Typecheck & Test Suite
npm run typecheck
npm test
npm run build
```
