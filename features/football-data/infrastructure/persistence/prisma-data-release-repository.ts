/**
 * Prisma DataRelease Repository Implementation
 * Authoritative source: docs/handbook/07_DATABASE.md
 */

import type { DataRelease as PrismaDataRelease, PrismaClient } from "@prisma/client";
import type { DataRelease } from "../../domain/entities";
import type { IDataReleaseRepository } from "../../domain/repository-contracts";
import type { DataReleaseStatus } from "../../domain/value-objects";

export class PrismaDataReleaseRepository implements IDataReleaseRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private mapRelease(r: PrismaDataRelease): DataRelease {
    return {
      id: r.id,
      version: r.version,
      dataDate: r.dataDate,
      importedDate: r.importedDate,
      sourceProvider: r.sourceProvider,
      sourceVersion: r.sourceVersion,
      playerCount: r.playerCount,
      clubCount: r.clubCount,
      transferCount: r.transferCount,
      countryCount: r.countryCount,
      status: r.status as DataReleaseStatus,
      notes: r.notes,
      previousReleaseId: r.previousReleaseId,
      checksum: r.checksum,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  async getLatestActive(): Promise<DataRelease | null> {
    const record = await this.db.dataRelease.findFirst({
      where: { status: "ACTIVE" },
      orderBy: { dataDate: "desc" },
    });
    if (!record) return null;
    return this.mapRelease(record);
  }

  async getByVersion(version: string): Promise<DataRelease | null> {
    const record = await this.db.dataRelease.findUnique({
      where: { version },
    });
    if (!record) return null;
    return this.mapRelease(record);
  }

  async getAll(): Promise<DataRelease[]> {
    const records = await this.db.dataRelease.findMany({
      orderBy: { dataDate: "desc" },
    });
    return records.map((r) => this.mapRelease(r));
  }

  async create(release: Omit<DataRelease, "id" | "createdAt" | "updatedAt">): Promise<DataRelease> {
    const record = await this.db.dataRelease.create({
      data: {
        version: release.version,
        dataDate: release.dataDate,
        importedDate: release.importedDate,
        sourceProvider: release.sourceProvider,
        sourceVersion: release.sourceVersion,
        playerCount: release.playerCount,
        clubCount: release.clubCount,
        transferCount: release.transferCount,
        countryCount: release.countryCount,
        status: release.status,
        notes: release.notes,
        previousReleaseId: release.previousReleaseId,
        checksum: release.checksum,
      },
    });
    return this.mapRelease(record);
  }

  async updateStatus(id: string, status: DataReleaseStatus): Promise<DataRelease> {
    const record = await this.db.dataRelease.update({
      where: { id },
      data: { status },
    });
    return this.mapRelease(record);
  }
}
