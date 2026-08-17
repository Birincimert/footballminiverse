# FootballMiniverse Media Asset Pipeline

## 1. Executive Summary & Philosophy

FootballMiniverse operates a dedicated, multi-provider media acquisition, verification, and provenance pipeline designed from the ground up for strict legal safety in commercial applications.

The fundamental operational principle is:

> **"No verified license = no asset."**

Missing photography is always preferable to legally ambiguous or unverified media. The user interface is engineered with high-end athletic monogram and SVG crest fallbacks so that gameplay and presentation remain exceptional even in the absence of a verified photograph.

---

## 2. Multi-Provider Architecture & Lifecycle

```
FootballMiniverse Entities (Players / Clubs / Countries)
                   │
                   ▼
       Media Candidate Resolver
        ├── OpenverseSearchProvider (license=cc0,pdm)
        └── WikimediaCommonsSearchProvider (Action API + extmetadata)
                   │
                   ▼
        Strict License Verification
       (CC0 1.0 & Public Domain / PDM ONLY; reject BY, SA, NC, ND, GFDL)
                   │
                   ▼
      Conservative Identity Matching
       (Scoring >= 0.85 -> STRONG MATCH; 0.75-0.84 -> STANDARD;
        Explicit contradiction overrides for sport / age / role mismatches)
                   │
                   ▼
      Candidate Ranking & Provider Selection
       (CC0 > PDM > Identity Score > Resolution > Metadata Richness)
                   │
                   ▼
            Safe Downloader
       (HTTPS, Magic Byte Signature, Size & Timeout Limits)
                   │
                   ▼
     Sharp Normalization & Multi-Variant Processing
       (WebP: 128x128, 256x256, 512x512 with attention cropping)
                   │
                   ▼
     Content Hashing & Deduplication (SHA-256)
                   │
                   ▼
        Local / Object Asset Storage
       (Deterministic paths: public/media/football/...)
                   │
                   ▼
           Provenance Registry
       (metadata.json + consolidated manifest.json + invalidation audit)
                   │
                   ▼
       UI Resolver & PlayerAvatar / ClubAvatar
```

---

## 3. Core Subsystem Contracts

All operations are abstracted behind clean TypeScript interfaces in `features/media/domain/contracts.ts`:

- **`IMediaSearchProvider`**: Searches candidate images with upstream license filtering. Implementations: `OpenverseSearchProvider`, `WikimediaCommonsSearchProvider`.
- **`IMediaLicenseVerifier`**: Enforces strict CC0/PDM policy, structured Wikimedia metadata evaluation, and canonical URI validation. Implementation: `StrictLicenseVerifier`.
- **`IMediaIdentityMatcher`**: Computes multi-signal confidence scores and enforces hard disqualifiers for unrelated sports, professions, or birth year discrepancies. Implementation: `MediaIdentityMatcher`.
- **`IMediaDownloader`**: Performs secure downloads with MIME & magic byte inspection. Implementation: `SafeMediaDownloader`.
- **`IMediaProcessor`**: Decodes and generates high-efficiency WebP variants using Sharp. Implementation: `SharpMediaProcessor`.
- **`IAssetStorage`**: Abstracts binary persistence (`LocalFileAssetStorage`, expandable to Cloudflare R2 / Vercel Blob / S3).
- **`IMediaAssetRegistry`**: Manages provenance manifests, takedown invalidations, and syncs `READY` records to database entities. Implementation: `JsonManifestMediaRegistry`.

---

## 4. Storage & Directory Layout

Media assets are stored deterministically under `public/media/football/`:

```
public/media/
├── manifest.json
└── football/
    ├── players/
    │   └── 418/
    │       ├── portrait.webp      (256x256 default)
    │       ├── portrait-128.webp  (128x128 thumbnail)
    │       ├── portrait-256.webp  (256x256 medium)
    │       ├── portrait-512.webp  (512x512 large)
    │       └── metadata.json      (Full provenance manifest)
    ├── clubs/
    │   └── 418/
    │       ├── logo.webp
    │       ├── logo-128.webp
    │       ├── logo-256.webp
    │       ├── logo-512.webp
    │       └── metadata.json
    └── countries/
        └── br/
            ├── flag.webp
            └── metadata.json
```

---

## 5. Takedown & Invalidation Workflow

If an asset's upstream license is disputed, changed, or questioned:
1. Run `npm run media:invalidate -- --id <asset-id> --reason "<explanation>"`.
2. The record's status is atomically changed to `INVALIDATED` with timestamp and reason preserved in `manifest.json` and `metadata.json`.
3. `MediaResolver` immediately returns `null`, causing the frontend `PlayerAvatar` or `ClubAvatar` to render the fallback athletic monogram.
4. The database remains untouched and the legal audit trail is preserved.

---

## 6. CLI Command Reference

| Command | Description | Example Usage |
| :--- | :--- | :--- |
| `npm run media:acquire` | Run batch acquisition with filters and provider selection | `npm run media:acquire -- --type players --limit 100 --provider all` |
| `npm run media:acquire -- --pilot` | Run standard 100-player / 30-club / 30-country pilot | `npm run media:acquire -- --pilot --provider all` |
| `npm run media:search` | Query candidates across providers and inspect scoring breakdown | `npm run media:search -- --query "Lionel Messi" --provider all` |
| `npm run media:invalidate` | Takedown or invalidate an asset | `npm run media:invalidate -- --id player-418-player_portrait --reason "Disputed license"` |
| `npm run media:verify` | Audit all on-disk assets, licenses, and SHA-256 checksums | `npm run media:verify` |
| `npm run media:report` | Generate provenance and coverage markdown reports | `npm run media:report` |
| `npm run media:cleanup` | Safely scan and delete unindexed or orphaned files | `npm run media:cleanup` |

---

## 7. Resumability & Polite API Usage

- The pipeline persists progress after each entity. If stopped or interrupted, re-running with `--resume` (the default) continues where it left off without duplicate downloads.
- `MEDIA_REQUEST_DELAY_MS` (default `500ms`), `MEDIA_MAX_CONCURRENCY` (default `2`), and `MEDIA_MAX_RETRIES` (default `3`) respect upstream Openverse and Wikimedia API usage policies.
