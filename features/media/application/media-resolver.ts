/**
 * Authoritative Media URL & Asset Resolver
 * Provider-agnostic resolver isolating UI components from raw filesystem paths or storage providers
 * Following docs/handbook/06_UI_SYSTEM.md and Section 9 & 10 of Hardening Spec.
 */

import type { IMediaAssetRegistry } from "../domain/contracts";
import type { MediaAssetKind, MediaEntityType, PermittedLicenseType } from "../domain/value-objects";
import { getSlugForPlayerId } from "../../football-data/domain/player-id-slug-mapper";

export interface MediaVariantOptions {
  variant?: "thumb" | "medium" | "large";
}

export interface ResolvedMediaAsset {
  source: "r2" | "local" | "fallback";
  url: string;
  width: number;
  height: number;
  entityType: MediaEntityType;
  entityId: string;
  isVerified: boolean;
}

export interface LegacyMediaAssetModel {
  id: string;
  entityType: string;
  entityId: string;
  assetType: string;
  url: string;
  provider: string;
  licenseType: string;
  attribution?: string | null;
  isApprovedForProduction: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class MediaResolver {
  constructor(private readonly registry?: IMediaAssetRegistry) {}

  /**
   * Deterministic local public URL pattern helper
   */
  static getLocalPlayerUrl(playerId: string, variant: "thumb" | "medium" | "large" = "medium"): string {
    const mappedSlug = getSlugForPlayerId(playerId);
    const safeId = (mappedSlug || playerId).replace(/[^a-zA-Z0-9_\-]/g, "_");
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

  static getLocalCompetitionUrl(competitionId: string, variant: "thumb" | "medium" | "large" = "medium"): string {
    const safeId = competitionId.replace(/[^a-zA-Z0-9_\-]/g, "_");
    const suffix = variant === "thumb" ? "-128" : variant === "large" ? "-512" : "-256";
    return `/media/football/competitions/${safeId}/logo${suffix}.webp`;
  }

  static getLocalCountryFlagUrl(countryCode: string, variant: "thumb" | "medium" | "large" = "thumb"): string {
    const safeCode = countryCode.replace(/[^a-zA-Z0-9_\-]/g, "_");
    const suffix = variant === "thumb" ? "-128" : variant === "large" ? "-512" : "-256";
    return `/media/football/countries/${safeCode}/flag${suffix}.webp`;
  }

  /**
   * Deterministic fallback SVG generator for clubs
   */
  static getClubFallbackSvg(clubNameOrCode: string): string {
    const trimmed = clubNameOrCode.trim();
    const initial =
      trimmed.length <= 4
        ? trimmed.toUpperCase()
        : (trimmed.split(/\s+/).map((w) => w[0]).join("").slice(0, 3) || "FC").toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="cg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%231e3a8a"/><stop offset="100%" stop-color="%230f172a"/></linearGradient></defs><path d="M64 8 L112 24 L112 72 C112 96 64 120 64 120 C64 120 16 96 16 72 L16 24 Z" fill="url(%23cg)" stroke="%233b82f6" stroke-width="3"/><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="32" fill="%2360a5fa">${initial}</text></svg>`;
  }

  /**
   * Deterministic fallback SVG generator for competitions
   */
  static getCompetitionFallbackSvg(compNameOrCode: string): string {
    const trimmed = compNameOrCode.trim();
    const initial =
      trimmed.length <= 4
        ? trimmed.toUpperCase()
        : (trimmed.split(/\s+/).map((w) => w[0]).join("").slice(0, 3) || "LGE").toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23d97706"/><stop offset="100%" stop-color="%2378350f"/></linearGradient></defs><circle cx="64" cy="64" r="56" fill="url(%23lg)" stroke="%23fbbf24" stroke-width="3"/><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" fill="%23fef3c7">${initial}</text></svg>`;
  }

  /**
   * Checks whether a media asset is legally eligible for production
   */
  static isAssetProductionEligible(asset: { licenseType: string; isApprovedForProduction: boolean }): boolean {
    if (!asset.isApprovedForProduction) {
      return false;
    }
    const permitted: string[] = [
      "PUBLIC_DOMAIN",
      "CREATIVE_COMMONS",
      "OFFICIAL_PARTNER",
      "INTERNAL_ASSET",
      "CC0",
      "PDM",
    ];
    if (process.env.NODE_ENV !== "production" && asset.licenseType === "EDITORIAL") {
      return true;
    }
    return permitted.includes(asset.licenseType);
  }

  /**
   * Builds canonical MediaAsset model with licensing metadata
   */
  static createMediaAsset(params: {
    entityType: string;
    entityId: string;
    assetType: string;
    url: string;
    provider: string;
    licenseType?: string;
    attribution?: string | null;
    isApprovedForProduction?: boolean;
  }): LegacyMediaAssetModel {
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

  // Instance bridge methods
  getClubFallbackSvg(clubName: string): string {
    return MediaResolver.getClubFallbackSvg(clubName);
  }

  getCompetitionFallbackSvg(compName: string): string {
    return MediaResolver.getCompetitionFallbackSvg(compName);
  }

  isAssetProductionEligible(asset: { licenseType: string; isApprovedForProduction: boolean }): boolean {
    return MediaResolver.isAssetProductionEligible(asset);
  }

  createMediaAsset(params: Parameters<typeof MediaResolver.createMediaAsset>[0]) {
    return MediaResolver.createMediaAsset(params);
  }

  resolveAssetUrl(
    asset: { url: string; licenseType: string; isApprovedForProduction: boolean } | null | undefined,
    options: { fallbackInitial?: string } = {}
  ): string {
    if (asset && this.isAssetProductionEligible(asset)) {
      return asset.url;
    }
    const initial = (options.fallbackInitial || "?").toUpperCase().slice(0, 2);
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23047857"/><stop offset="100%" stop-color="%23134e4a"/></linearGradient></defs><rect width="100%" height="100%" rx="16" fill="url(%23g)"/><circle cx="64" cy="64" r="48" fill="none" stroke="%23ffffff" stroke-width="2" opacity="0.15"/><path d="M16 64h96M64 16v96" fill="none" stroke="%23ffffff" stroke-width="2" opacity="0.15"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="42" fill="%23ffffff">${initial}</text></svg>`;
  }

  /**
   * Resolves a canonical media asset returning a normalized ResolvedMediaAsset DTO
   */
  async resolveAsset(
    entityType: MediaEntityType,
    entityId: string,
    assetKind: MediaAssetKind,
    fallbackInfo?: { name?: string; initial?: string; flagEmoji?: string },
    options: MediaVariantOptions = {}
  ): Promise<ResolvedMediaAsset> {
    const variantKey = options.variant || "medium";
    const dimension = variantKey === "thumb" ? 128 : variantKey === "large" ? 512 : 256;

    if (this.registry) {
      const record = await this.registry.getByEntity(entityType, entityId, assetKind);
      if (record && record.status === "READY") {
        const variantInfo = record.variants[variantKey];
        const publicUrl = variantInfo ? variantInfo.publicUrl : record.primaryPublicUrl;
        const isR2 = publicUrl.startsWith("http") && !publicUrl.includes("localhost");

        return {
          source: isR2 ? "r2" : "local",
          url: publicUrl,
          width: variantInfo?.width || dimension,
          height: variantInfo?.height || dimension,
          entityType,
          entityId,
          isVerified: true,
        };
      }
    }

    // Deterministic fallback resolution
    let fallbackUrl = "";
    if (entityType === "PLAYER") {
      const initial = (fallbackInfo?.initial || fallbackInfo?.name?.slice(0, 2) || "FB").toUpperCase();
      fallbackUrl = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="100%" height="100%" rx="16" fill="%23047857"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="42" fill="%23ffffff">${initial}</text></svg>`;
    } else if (entityType === "CLUB") {
      const initial = (fallbackInfo?.initial || fallbackInfo?.name?.slice(0, 3) || "FC").toUpperCase();
      fallbackUrl = MediaResolver.getClubFallbackSvg(initial);
    } else if (entityType === "COMPETITION") {
      const initial = (fallbackInfo?.initial || fallbackInfo?.name?.slice(0, 3) || "LGE").toUpperCase();
      fallbackUrl = MediaResolver.getCompetitionFallbackSvg(initial);
    } else {
      fallbackUrl = `/media/football/countries/${entityId.replace(/[^a-zA-Z0-9_\-]/g, "_")}/flag-128.webp`;
    }

    return {
      source: "fallback",
      url: fallbackUrl,
      width: dimension,
      height: dimension,
      entityType,
      entityId,
      isVerified: false,
    };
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

export const mediaResolver = new MediaResolver();
