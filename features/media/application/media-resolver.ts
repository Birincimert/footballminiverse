/**
 * High-Level Media URL Resolver
 * Provider-agnostic resolver isolating UI components from raw filesystem paths or storage providers
 */

import type { IMediaAssetRegistry } from "../domain/contracts";
import type { MediaAssetKind, MediaEntityType } from "../domain/value-objects";

export interface MediaVariantOptions {
  variant?: "thumb" | "medium" | "large";
}

export class MediaResolver {
  constructor(private readonly registry?: IMediaAssetRegistry) {}

  /**
   * Deterministic local public URL pattern helper
   */
  static getLocalPlayerUrl(playerId: string, variant: "thumb" | "medium" | "large" = "medium"): string {
    const safeId = playerId.replace(/[^a-zA-Z0-9_\-]/g, "_");
    const suffix = variant === "thumb" ? "-128" : variant === "large" ? "-512" : "-256";
    return `/media/football/players/${safeId}/portrait${suffix}.webp`;
  }

  static getLocalClubUrl(clubId: string, variant: "thumb" | "medium" | "large" = "medium"): string {
    const safeId = clubId.replace(/[^a-zA-Z0-9_\-]/g, "_");
    const suffix = variant === "thumb" ? "-128" : variant === "large" ? "-512" : "-256";
    return `/media/football/clubs/${safeId}/logo${suffix}.webp`;
  }

  static getLocalNationalTeamUrl(countryCode: string, variant: "thumb" | "medium" | "large" = "medium"): string {
    const safeCode = countryCode.replace(/[^a-zA-Z0-9_\-]/g, "_");
    const suffix = variant === "thumb" ? "-128" : variant === "large" ? "-512" : "-256";
    return `/media/football/national-teams/${safeCode}/emblem${suffix}.webp`;
  }

  async resolveUrl(
    entityType: MediaEntityType,
    entityId: string,
    assetKind: MediaAssetKind,
    options: MediaVariantOptions = {}
  ): Promise<string | null> {
    if (!this.registry) {
      return null;
    }

    const record = await this.registry.getByEntity(entityType, entityId, assetKind);
    if (!record || record.status !== "READY") {
      return null;
    }

    const variantKey = options.variant || "medium";
    const variantInfo = record.variants[variantKey];
    if (variantInfo) {
      return variantInfo.publicUrl;
    }

    return record.primaryPublicUrl;
  }

  async getPlayerPortraitUrl(playerId: string, options: MediaVariantOptions = {}): Promise<string | null> {
    return this.resolveUrl("PLAYER", playerId, "PLAYER_PORTRAIT", options);
  }

  async getClubLogoUrl(clubId: string, options: MediaVariantOptions = {}): Promise<string | null> {
    return this.resolveUrl("CLUB", clubId, "CLUB_LOGO", options);
  }

  async getNationalTeamEmblemUrl(countryCode: string, options: MediaVariantOptions = {}): Promise<string | null> {
    return this.resolveUrl("NATIONAL_TEAM", countryCode, "NATIONAL_TEAM_EMBLEM", options);
  }
}
