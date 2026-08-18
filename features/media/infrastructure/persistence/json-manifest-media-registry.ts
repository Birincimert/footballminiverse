/**
 * JSON Manifest & Persistence Media Registry
 * Stores individual entity metadata.json and consolidated manifest index
 * Optionally syncs READY records to Prisma MediaAsset model
 */

import * as fs from "fs/promises";
import * as path from "path";
import type { PrismaClient } from "@prisma/client";
import type {
  AcquisitionFilter,
  IAssetStorage,
  IMediaAssetRegistry,
} from "../../domain/contracts";
import type {
  MediaAssetKind,
  MediaEntityType,
  MediaPipelineStatus,
  MediaProvenanceRecord,
} from "../../domain/value-objects";

export class JsonManifestMediaRegistry implements IMediaAssetRegistry {
  private readonly storage: IAssetStorage;
  private readonly baseDir: string;
  private readonly prisma?: PrismaClient;
  private manifestCache: Map<string, MediaProvenanceRecord> = new Map();
  private isLoaded = false;

  constructor(options: { storage: IAssetStorage; baseDir?: string; prisma?: PrismaClient }) {
    this.storage = options.storage;
    this.baseDir = options.baseDir || path.resolve(process.cwd(), "public", "media");
    this.prisma = options.prisma;
  }

  private getManifestIndexPath(): string {
    return path.join(this.baseDir, "manifest.json");
  }

  private async loadIndex(): Promise<void> {
    if (this.isLoaded) {
      return;
    }

    try {
      const manifestPath = this.getManifestIndexPath();
      const content = await fs.readFile(manifestPath, "utf8");
      const records: MediaProvenanceRecord[] = JSON.parse(content);
      this.manifestCache.clear();
      for (const rec of records) {
        this.manifestCache.set(rec.id, {
          ...rec,
          verifiedAt: new Date(rec.verifiedAt),
          downloadedAt: rec.downloadedAt ? new Date(rec.downloadedAt) : null,
          processedAt: rec.processedAt ? new Date(rec.processedAt) : null,
          createdAt: new Date(rec.createdAt),
          updatedAt: new Date(rec.updatedAt),
        });
      }
    } catch {
      // Manifest does not exist yet; initialize empty cache
      this.manifestCache.clear();
    }
    this.isLoaded = true;
  }

  private async persistIndex(): Promise<void> {
    const manifestPath = this.getManifestIndexPath();
    await fs.mkdir(path.dirname(manifestPath), { recursive: true });
    const records = Array.from(this.manifestCache.values());
    await fs.writeFile(manifestPath, JSON.stringify(records, null, 2), "utf8");
  }

  async getById(id: string): Promise<MediaProvenanceRecord | null> {
    await this.loadIndex();
    return this.manifestCache.get(id) || null;
  }

  async getByEntity(
    entityType: MediaEntityType,
    entityId: string,
    assetKind: MediaAssetKind
  ): Promise<MediaProvenanceRecord | null> {
    await this.loadIndex();
    for (const record of this.manifestCache.values()) {
      if (
        record.entityType === entityType &&
        record.entityId === entityId &&
        record.assetKind === assetKind
      ) {
        return record;
      }
    }
    return null;
  }

  async save(record: MediaProvenanceRecord): Promise<void> {
    await this.loadIndex();
    this.manifestCache.set(record.id, record);

    // Write individual metadata.json in entity storage folder
    const metadataRelPath = `${path.dirname(record.primaryRelativePath)}/metadata.json`;
    await this.storage.save(metadataRelPath, JSON.stringify(record, null, 2));

    // Update global manifest
    await this.persistIndex();

    // Optionally sync to Prisma MediaAsset if DB is available and record is READY
    if (this.prisma && record.status === "READY") {
      try {
        const entityTypeMapping: Record<MediaEntityType, "PLAYER" | "CLUB" | "COUNTRY" | "COMPETITION"> = {
          PLAYER: "PLAYER",
          CLUB: "CLUB",
          COUNTRY: "COUNTRY",
          NATIONAL_TEAM: "COUNTRY",
          COMPETITION: "COMPETITION",
        };

        const assetTypeMapping: Record<MediaAssetKind, string> = {
          PLAYER_PORTRAIT: "PLAYER_AVATAR",
          CLUB_LOGO: "CLUB_LOGO",
          COUNTRY_FLAG: "COUNTRY_FLAG",
          NATIONAL_TEAM_EMBLEM: "COUNTRY_FLAG",
          COMPETITION_LOGO: "COMPETITION_LOGO",
        };

        await this.prisma.mediaAsset.upsert({
          where: {
            entityType_entityId_assetType: {
              entityType: entityTypeMapping[record.entityType],
              entityId: record.entityId,
              assetType: assetTypeMapping[record.assetKind],
            },
          },
          update: {
            url: record.primaryPublicUrl,
            provider: record.license.provider,
            licenseType: record.license.licenseType === "CC0" ? "CREATIVE_COMMONS" : "PUBLIC_DOMAIN",
            attribution: record.license.attributionText,
            isApprovedForProduction: true,
            updatedAt: new Date(),
          },
          create: {
            id: record.id,
            entityType: entityTypeMapping[record.entityType],
            entityId: record.entityId,
            assetType: assetTypeMapping[record.assetKind],
            url: record.primaryPublicUrl,
            provider: record.license.provider,
            licenseType: record.license.licenseType === "CC0" ? "CREATIVE_COMMONS" : "PUBLIC_DOMAIN",
            attribution: record.license.attributionText,
            isApprovedForProduction: true,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
          },
        });
      } catch (err: unknown) {
        console.warn(`[MediaRegistry] Non-fatal DB sync warning: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  async invalidate(id: string, reason: string): Promise<boolean> {
    await this.loadIndex();
    const record = this.manifestCache.get(id);
    if (!record) {
      return false;
    }

    const now = new Date();
    record.status = "INVALIDATED";
    record.invalidationReason = reason;
    record.invalidatedAt = now;
    record.updatedAt = now;

    this.manifestCache.set(id, record);

    // Update individual metadata.json
    const metadataRelPath = `${path.dirname(record.primaryRelativePath)}/metadata.json`;
    await this.storage.save(metadataRelPath, JSON.stringify(record, null, 2));

    // Update global manifest
    await this.persistIndex();

    // If DB is available, mark isApprovedForProduction = false
    if (this.prisma) {
      try {
        const entityTypeMapping: Record<MediaEntityType, "PLAYER" | "CLUB" | "COUNTRY" | "COMPETITION"> = {
          PLAYER: "PLAYER",
          CLUB: "CLUB",
          COUNTRY: "COUNTRY",
          NATIONAL_TEAM: "COUNTRY",
          COMPETITION: "COMPETITION",
        };

        const assetTypeMapping: Record<MediaAssetKind, "PLAYER_AVATAR" | "CLUB_LOGO" | "COUNTRY_FLAG" | "COMPETITION_LOGO"> = {
          PLAYER_PORTRAIT: "PLAYER_AVATAR",
          CLUB_LOGO: "CLUB_LOGO",
          COUNTRY_FLAG: "COUNTRY_FLAG",
          NATIONAL_TEAM_EMBLEM: "COUNTRY_FLAG",
          COMPETITION_LOGO: "COMPETITION_LOGO",
        };

        await this.prisma.mediaAsset.updateMany({
          where: {
            entityType: entityTypeMapping[record.entityType],
            entityId: record.entityId,
            assetType: assetTypeMapping[record.assetKind],
          },
          data: {
            isApprovedForProduction: false,
            updatedAt: now,
          },
        });
      } catch {}
    }

    return true;
  }

  async getAll(filter: AcquisitionFilter = {}): Promise<MediaProvenanceRecord[]> {
    await this.loadIndex();
    let results = Array.from(this.manifestCache.values());

    if (filter.entityType) {
      results = results.filter((r) => r.entityType === filter.entityType);
    }

    if (filter.status) {
      results = results.filter((r) => r.status === filter.status);
    }

    const offset = filter.offset || 0;
    const limit = filter.limit || results.length;

    return results.slice(offset, offset + limit);
  }

  async count(status?: MediaPipelineStatus): Promise<number> {
    await this.loadIndex();
    if (!status) {
      return this.manifestCache.size;
    }
    let count = 0;
    for (const record of this.manifestCache.values()) {
      if (record.status === status) {
        count++;
      }
    }
    return count;
  }

  async delete(id: string): Promise<boolean> {
    await this.loadIndex();
    const record = this.manifestCache.get(id);
    if (!record) {
      return false;
    }

    this.manifestCache.delete(id);
    await this.persistIndex();
    return true;
  }
}
