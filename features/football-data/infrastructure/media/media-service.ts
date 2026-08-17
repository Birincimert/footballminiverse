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
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="100%" height="100%" fill="%231e293b"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="44" fill="%2394a3b8">${initial}</text></svg>`;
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
