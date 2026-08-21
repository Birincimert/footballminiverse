/**
 * Media Asset Licensing & Resolution Bridge
 * Forwards to authoritative MediaResolver in features/media
 * Following docs/handbook/06_UI_SYSTEM.md and Section 9 & 10 of Hardening Spec
 */

import { MediaResolver, mediaResolver } from "../../../media/application/media-resolver";
import type { MediaAsset } from "../../domain/entities";
import type { MediaAssetType, MediaLicenseType } from "../../domain/value-objects";

export interface MediaResolutionOptions {
  fallbackInitial?: string;
  allowEditorialInDev?: boolean;
}

export class MediaService {
  isAssetProductionEligible(asset: MediaAsset): boolean {
    return MediaResolver.isAssetProductionEligible(asset);
  }

  resolveAssetUrl(asset: MediaAsset | null | undefined, options: MediaResolutionOptions = {}): string {
    return mediaResolver.resolveAssetUrl(asset, options);
  }

  getClubFallbackSvg(clubName: string): string {
    return MediaResolver.getClubFallbackSvg(clubName);
  }

  getCompetitionFallbackSvg(compName: string): string {
    return MediaResolver.getCompetitionFallbackSvg(compName);
  }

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
    return MediaResolver.createMediaAsset(
      params as unknown as Parameters<typeof MediaResolver.createMediaAsset>[0]
    ) as unknown as MediaAsset;
  }
}

export const mediaService = new MediaService();
