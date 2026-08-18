/**
 * Media Pipeline Domain Value Objects & Enums
 * Following strict CC0 / Public Domain zero-risk licensing policy
 */

export type MediaEntityType = "PLAYER" | "CLUB" | "NATIONAL_TEAM" | "COUNTRY" | "COMPETITION";

export type MediaAssetKind =
  | "PLAYER_PORTRAIT"
  | "CLUB_LOGO"
  | "NATIONAL_TEAM_EMBLEM"
  | "COUNTRY_FLAG"
  | "COMPETITION_LOGO";

export type MediaPipelineStatus =
  | "DISCOVERED"
  | "LICENSE_VERIFIED"
  | "IDENTITY_VERIFIED"
  | "DOWNLOADED"
  | "PROCESSED"
  | "READY"
  | "NEEDS_REVIEW"
  | "REJECTED"
  | "FAILED"
  | "NO_LICENSE_FOUND"
  | "INVALIDATED";

export type PermittedLicenseType = "CC0" | "PDM";

export interface VerifiedMediaLicense {
  licenseType: PermittedLicenseType;
  licenseUrl: string;
  licenseVersion?: string;
  source: string; // e.g. "wikimedia", "openverse", "rawpixel"
  provider: string; // e.g. "openverse", "wikimedia"
  creator?: string | null;
  creatorUrl?: string | null;
  originalUrl: string;
  landingPageUrl?: string | null;
  attributionText?: string | null;
  verifiedAt: Date;
  verificationMethod: "STRICT_METADATA_MATCH" | "DIRECT_UPSTREAM_CHECK" | "CANONICAL_URI_VALIDATION";
}

export interface ImageVariantInfo {
  size: 128 | 256 | 512;
  relativePath: string;
  publicUrl: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  mimeType: "image/webp";
}

export interface MediaProvenanceRecord {
  id: string;
  entityType: MediaEntityType;
  entityId: string;
  assetKind: MediaAssetKind;
  status: MediaPipelineStatus;
  statusReason?: string | null;
  invalidatedAt?: Date | null;
  invalidationReason?: string | null;
  license: VerifiedMediaLicense;
  originalUrl: string;
  downloadedAt?: Date | null;
  processedAt?: Date | null;
  verifiedAt: Date;
  sha256Hash: string;
  sourceWidth: number;
  sourceHeight: number;
  sourceMimeType: string;
  variants: {
    thumb?: ImageVariantInfo; // 128x128
    medium?: ImageVariantInfo; // 256x256
    large?: ImageVariantInfo; // 512x512
  };
  primaryRelativePath: string; // Relative to media storage root
  primaryPublicUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IdentityMatchSignal {
  signalName: string;
  scoreDelta: number;
  reason: string;
}

export interface IdentityMatchScore {
  isMatch: boolean;
  needsReview: boolean;
  totalScore: number; // 0.0 to 1.0
  signals: IdentityMatchSignal[];
  disqualificationReason?: string | null;
}

export interface MediaCandidateItem {
  id: string;
  title: string;
  url: string;
  creator?: string | null;
  creatorUrl?: string | null;
  foreignLandingUrl?: string | null;
  license: string; // raw upstream license tag, e.g. "cc0", "pdm"
  licenseVersion?: string;
  licenseUrl?: string;
  provider: string; // e.g. "openverse"
  source: string; // e.g. "wikimedia"
  tags?: string[];
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  fileSizeBytes?: number;
}
