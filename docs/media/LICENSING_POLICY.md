# FootballMiniverse Media Licensing & Legal Policy

## 1. Absolute License Policy

FootballMiniverse strictly permits only two categories of digital media:

1. **Creative Commons Zero 1.0 Universal (CC0)**
   - Canonical URL: `https://creativecommons.org/publicdomain/zero/1.0/`
2. **Public Domain / Public Domain Mark 1.0 (PDM)**
   - Canonical URL: `https://creativecommons.org/publicdomain/mark/1.0/`

---

## 2. Wikimedia Commons Notice & Verification Standard

> [!WARNING]
> **"Presence on Wikimedia Commons does NOT imply CC0 or Public Domain."**

Wikimedia Commons hosts millions of media files licensed under `CC BY-SA` or `GFDL`, which are legally unsuitable for non-copyleft commercial use.

Therefore, our pipeline never assumes Wikimedia Commons content is free for commercial use. Instead:
- Every image's structured `extmetadata` (`LicenseShortName`, `LicenseUrl`, `License`, `UsageTerms`, `Copyrighted`) is individually parsed and validated.
- Images with `CC BY`, `CC BY-SA`, `GFDL`, or `Copyrighted: True` without explicit CC0/Public Domain dedication are strictly rejected at the verification boundary.

---

## 3. Prohibited Categories (Auto-Rejected)

The pipeline automatically and permanently rejects:

- ❌ `CC BY` (Attribution required)
- ❌ `CC BY-SA` (Share-Alike / copyleft contagion)
- ❌ `CC BY-NC` / `CC BY-NC-SA` (Non-commercial only)
- ❌ `CC BY-ND` / `CC BY-NC-ND` (No derivatives)
- ❌ `GFDL` (GNU Free Documentation License)
- ❌ Editorial-only photography
- ❌ Copyrighted news agency assets (Getty Images, Shutterstock, Alamy, AP, Reuters, AFP, ESPN)
- ❌ Copyrighted club and competition press photos (FIFA, UEFA, Transfermarkt)
- ❌ Social media imagery
- ❌ Unclear, unverified, or ambiguous licensing declarations

---

## 4. Upstream Verification & Provenance

- Results from upstream providers are never trusted on faith.
- Both the search query and the verification step require explicit confirmation of CC0/PDM.
- Upstream metadata (creator, creator URL, source, license URL, landing page) is captured immutably in `metadata.json` alongside the binary asset.

---

## 5. Takedown & License Invalidation Workflow

If an upstream license is ever changed, disputed, or challenged:

1. Run `npm run media:invalidate -- --id <asset-id> --reason "<explanation>"`.
2. The record's status is atomically changed to `INVALIDATED` with timestamp and reason preserved in `manifest.json` and `metadata.json`.
3. `MediaResolver` immediately returns `null`, causing the frontend `PlayerAvatar` or `ClubAvatar` to render the fallback athletic monogram.
4. The database remains untouched and the legal audit trail is preserved.
