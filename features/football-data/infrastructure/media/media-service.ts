/**
 * Media Asset Licensing & Resolution Service
 * Following docs/handbook/06_UI_SYSTEM.md and 07_DATABASE.md #27
 */

import type { MediaAsset } from "../../domain/entities";
import type { MediaAssetType, MediaLicenseType } from "../../domain/value-objects";

export interface MediaResolutionOptions {
  fallbackInitial?: string;
  allowEditorialInDev?: boolean;
}

export class MediaService {
  /**
   * Checks whether a media asset is legally eligible for display in production
   */
  isAssetProductionEligible(asset: MediaAsset): boolean {
    if (!asset.isApprovedForProduction) {
      return false;
    }

    const permittedLicenses: MediaLicenseType[] = [
      "PUBLIC_DOMAIN",
      "CREATIVE_COMMONS",
      "OFFICIAL_PARTNER",
      "INTERNAL_ASSET",
    ];

    // In non-commercial development, EDITORIAL may be tolerated if flagged
    if (process.env.NODE_ENV !== "production" && asset.licenseType === "EDITORIAL") {
      return true;
    }

    return permittedLicenses.includes(asset.licenseType);
  }

  /**
   * Resolves safe display URL with fallback avatar/icon
   */
  resolveAssetUrl(asset: MediaAsset | null | undefined, options: MediaResolutionOptions = {}): string {
    if (asset && this.isAssetProductionEligible(asset)) {
      return asset.url;
    }

    // Return deterministic fallback avatar / monogram
    const initial = (options.fallbackInitial || "?").toUpperCase().slice(0, 2);
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23047857"/><stop offset="100%" stop-color="%23134e4a"/></linearGradient></defs><rect width="100%" height="100%" rx="16" fill="url(%23g)"/><circle cx="64" cy="64" r="48" fill="none" stroke="%23ffffff" stroke-width="2" opacity="0.15"/><path d="M16 64h96M64 16v96" fill="none" stroke="%23ffffff" stroke-width="2" opacity="0.15"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="42" fill="%23ffffff">${initial}</text></svg>`;
  }

  /**
   * Generates a deterministic Club Crest SVG fallback
   */
  getClubFallbackSvg(clubName: string): string {
    const initial = (clubName.split(/\s+/).map((w) => w[0]).join("").slice(0, 3) || "FC").toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="cg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%231e3a8a"/><stop offset="100%" stop-color="%230f172a"/></linearGradient></defs><path d="M64 8 L112 24 L112 72 C112 96 64 120 64 120 C64 120 16 96 16 72 L16 24 Z" fill="url(%23cg)" stroke="%233b82f6" stroke-width="3"/><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="32" fill="%2360a5fa">${initial}</text></svg>`;
  }

  /**
   * Generates a deterministic Competition Badge SVG fallback
   */
  getCompetitionFallbackSvg(compName: string): string {
    const initial = (compName.split(/\s+/).map((w) => w[0]).join("").slice(0, 3) || "LGE").toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23d97706"/><stop offset="100%" stop-color="%2378350f"/></linearGradient></defs><circle cx="64" cy="64" r="56" fill="url(%23lg)" stroke="%23fbbf24" stroke-width="3"/><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" fill="%23fef3c7">${initial}</text></svg>`;
  }

  /**
   * Builds canonical MediaAsset model with licensing metadata
   */
  createMediaAsset(params: {
    entityType: MediaAsset["entityType"];
    entityId: string;
    assetType: MediaAssetType;
    url: string;
    provider: string;
    licenseType?: MediaLicenseType;
    attribution?: string | null;
    isApprovedForProduction?: boolean;
  }): MediaAsset {
    const now = new Date();
    return {
      id: `${params.entityType.toLowerCase()}-${params.entityId}-${params.assetType.toLowerCase()}`,
      entityType: params.entityType,
      entityId: params.entityId,
      assetType: params.assetType,
      url: params.url,
      provider: params.provider,
      licenseType: params.licenseType || "EDITORIAL",
      attribution: params.attribution || null,
      isApprovedForProduction: params.isApprovedForProduction ?? true,
      createdAt: now,
      updatedAt: now,
    };
  }
}

export const mediaService = new MediaService();
