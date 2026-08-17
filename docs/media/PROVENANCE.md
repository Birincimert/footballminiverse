# FootballMiniverse Media Provenance & Audit Trail

## 1. Provenance Manifest Specification

For every media asset managed by the pipeline, a `metadata.json` manifest is written to the entity's storage folder and indexed in `public/media/manifest.json`.

```json
{
  "id": "player-418-player_portrait",
  "entityType": "PLAYER",
  "entityId": "418",
  "assetKind": "PLAYER_PORTRAIT",
  "status": "READY",
  "license": {
    "licenseType": "CC0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "licenseVersion": "1.0",
    "source": "wikimedia",
    "provider": "openverse",
    "creator": "Photographer Name",
    "creatorUrl": "https://commons.wikimedia.org/wiki/User:Photographer",
    "originalUrl": "https://upload.wikimedia.org/.../photo.jpg",
    "landingPageUrl": "https://commons.wikimedia.org/wiki/File:photo.jpg",
    "attributionText": "Creator: Photographer Name",
    "verifiedAt": "2026-08-17T18:00:00.000Z",
    "verificationMethod": "STRICT_METADATA_MATCH"
  },
  "originalUrl": "https://upload.wikimedia.org/.../photo.jpg",
  "downloadedAt": "2026-08-17T18:00:05.000Z",
  "processedAt": "2026-08-17T18:00:06.000Z",
  "verifiedAt": "2026-08-17T18:00:00.000Z",
  "sha256Hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "sourceWidth": 1024,
  "sourceHeight": 1280,
  "sourceMimeType": "image/jpeg",
  "variants": {
    "thumb": {
      "size": 128,
      "relativePath": "football/players/418/portrait-128.webp",
      "publicUrl": "/media/football/players/418/portrait-128.webp",
      "width": 128,
      "height": 128,
      "fileSizeBytes": 4200,
      "mimeType": "image/webp"
    },
    "medium": {
      "size": 256,
      "relativePath": "football/players/418/portrait-256.webp",
      "publicUrl": "/media/football/players/418/portrait-256.webp",
      "width": 256,
      "height": 256,
      "fileSizeBytes": 12800,
      "mimeType": "image/webp"
    },
    "large": {
      "size": 512,
      "relativePath": "football/players/418/portrait-512.webp",
      "publicUrl": "/media/football/players/418/portrait-512.webp",
      "width": 512,
      "height": 512,
      "fileSizeBytes": 38400,
      "mimeType": "image/webp"
    }
  },
  "primaryRelativePath": "football/players/418/portrait.webp",
  "primaryPublicUrl": "/media/football/players/418/portrait.webp",
  "createdAt": "2026-08-17T18:00:06.000Z",
  "updatedAt": "2026-08-17T18:00:06.000Z"
}
```

---

## 2. Integrity Verification

Running `npm run media:verify` performs a full cryptographic audit:
1. Validates `license.licenseType === 'CC0' || 'PDM'`
2. Verifies presence of all WebP variant files on disk
3. Computes on-disk SHA-256 hash and verifies integrity against the recorded provenance manifest
