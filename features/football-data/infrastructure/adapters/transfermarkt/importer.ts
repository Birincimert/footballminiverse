/**
 * Transfermarkt Dataset Importer & ETL Pipeline
 * Implements deterministic snapshot parsing, normalization, validation, and database transaction.
 * Following docs/handbook/10_DATA_PROVIDER_ARCHITECTURE.md
 */

import { createHash } from "crypto";
import type { PrismaClient } from "@prisma/client";
import type { DataRelease } from "../../../domain/entities";
import { TransfermarktMapper } from "./mapper";
import type { RawDatasetPackage } from "./schemas";
import { DatasetValidator, type ValidationStats } from "./validator";

export interface ImportResult {
  success: boolean;
  dataRelease?: DataRelease;
  stats: ValidationStats;
  errors: string[];
  warnings: string[];
}

export class TransfermarktDatasetImporter {
  private readonly validator: DatasetValidator;
  private readonly mapper: TransfermarktMapper;
  private readonly db?: PrismaClient;

  constructor(db?: PrismaClient) {
    this.validator = new DatasetValidator();
    this.mapper = new TransfermarktMapper();
    this.db = db;
  }

  /**
   * Computes a deterministic SHA-256 checksum of raw dataset content
   */
  computeChecksum(data: RawDatasetPackage): string {
    const serialized = JSON.stringify({
      manifest: data.manifest,
      countries: data.countries.map((c) => ({ id: c.country_id, name: c.name })),
      clubs: data.clubs.map((c) => ({ id: c.club_id, name: c.name })),
      players: data.players.map((p) => ({ id: p.player_id, name: p.name })),
    });
    return createHash("sha256").update(serialized).digest("hex");
  }

  /**
   * Runs the complete ETL pipeline on a dataset package.
   * If validation fails, halts before any database writes.
   */
  async import(rawPackage: unknown): Promise<ImportResult> {
    // 1. Validation phase
    const validation = this.validator.validate(rawPackage);

    if (!validation.isValid || !validation.validatedData) {
      return {
        success: false,
        stats: validation.stats,
        errors: validation.errors,
        warnings: validation.warnings,
      };
    }

    const data = validation.validatedData;
    const checksum = this.computeChecksum(data);

    // 2. Normalization & Mapping Phase
    const countryIdMap = new Map<string, string>();
    const mappedCountries = data.countries.map((raw) => {
      const mapped = this.mapper.mapCountry(raw);
      countryIdMap.set(String(raw.country_id), mapped.country.id);
      return mapped;
    });

    const clubIdMap = new Map<string, string>();
    const mappedClubs = data.clubs.map((raw) => {
      const mapped = this.mapper.mapClub(raw, countryIdMap);
      clubIdMap.set(String(raw.club_id), mapped.club.id);
      return mapped;
    });

    const playerIdMap = new Map<string, string>();
    const mappedPlayers = data.players.map((raw) => {
      const mapped = this.mapper.mapPlayer(raw, countryIdMap, clubIdMap);
      playerIdMap.set(String(raw.player_id), mapped.player.id);
      return mapped;
    });

    const mappedPlayerClubs = (data.player_clubs || [])
      .map((raw) => this.mapper.mapPlayerClub(raw, playerIdMap, clubIdMap))
      .filter((pc): pc is NonNullable<typeof pc> => pc !== null);

    const mappedTransfers = (data.transfers || [])
      .map((raw) => this.mapper.mapTransfer(raw, playerIdMap, clubIdMap))
      .filter((t): t is NonNullable<typeof t> => t !== null);

    // 3. Database Persistence (when DB client is provided)
    if (this.db) {
      const client = this.db;

      try {
        await client.$transaction(async (tx) => {
          // A. Upsert Countries
          for (const { country, externalIdentity } of mappedCountries) {
            await tx.country.upsert({
              where: { id: country.id },
              update: {
                name: country.name,
                code: country.code,
                flagEmoji: country.flagEmoji,
                flagUrl: country.flagUrl,
              },
              create: {
                id: country.id,
                name: country.name,
                code: country.code,
                flagEmoji: country.flagEmoji,
                flagUrl: country.flagUrl,
              },
            });

            await tx.externalIdentity.upsert({
              where: {
                provider_entityType_externalId: {
                  provider: externalIdentity.provider,
                  entityType: externalIdentity.entityType,
                  externalId: externalIdentity.externalId,
                },
              },
              update: { internalId: externalIdentity.internalId },
              create: {
                id: externalIdentity.id,
                provider: externalIdentity.provider,
                entityType: externalIdentity.entityType,
                externalId: externalIdentity.externalId,
                internalId: externalIdentity.internalId,
              },
            });
          }

          // B. Upsert Clubs
          for (const { club, externalIdentity } of mappedClubs) {
            await tx.club.upsert({
              where: { id: club.id },
              update: {
                name: club.name,
                shortName: club.shortName,
                countryId: club.countryId,
                logoUrl: club.logoUrl,
                foundedYear: club.foundedYear,
                stadium: club.stadium,
                primaryColor: club.primaryColor,
              },
              create: {
                id: club.id,
                name: club.name,
                shortName: club.shortName,
                countryId: club.countryId,
                logoUrl: club.logoUrl,
                foundedYear: club.foundedYear,
                stadium: club.stadium,
                primaryColor: club.primaryColor,
              },
            });

            await tx.externalIdentity.upsert({
              where: {
                provider_entityType_externalId: {
                  provider: externalIdentity.provider,
                  entityType: externalIdentity.entityType,
                  externalId: externalIdentity.externalId,
                },
              },
              update: { internalId: externalIdentity.internalId },
              create: {
                id: externalIdentity.id,
                provider: externalIdentity.provider,
                entityType: externalIdentity.entityType,
                externalId: externalIdentity.externalId,
                internalId: externalIdentity.internalId,
              },
            });
          }

          // C. Upsert Players
          for (const { player, externalIdentity } of mappedPlayers) {
            await tx.player.upsert({
              where: { id: player.id },
              update: {
                slug: player.slug,
                firstName: player.firstName,
                lastName: player.lastName,
                fullName: player.fullName,
                displayName: player.displayName,
                knownAs: player.knownAs,
                dateOfBirth: player.dateOfBirth,
                nationalityId: player.nationalityId,
                heightCm: player.heightCm,
                preferredFoot: player.preferredFoot,
                positionCategory: player.positionCategory,
                specificPosition: player.specificPosition,
                avatarUrl: player.avatarUrl,
                isRetired: player.isRetired,
                trophiesWon: player.trophiesWon || [],
              },
              create: {
                id: player.id,
                slug: player.slug,
                firstName: player.firstName,
                lastName: player.lastName,
                fullName: player.fullName,
                displayName: player.displayName,
                knownAs: player.knownAs,
                dateOfBirth: player.dateOfBirth,
                nationalityId: player.nationalityId,
                heightCm: player.heightCm,
                preferredFoot: player.preferredFoot,
                positionCategory: player.positionCategory,
                specificPosition: player.specificPosition,
                avatarUrl: player.avatarUrl,
                isRetired: player.isRetired,
                trophiesWon: player.trophiesWon || [],
              },
            });

            await tx.externalIdentity.upsert({
              where: {
                provider_entityType_externalId: {
                  provider: externalIdentity.provider,
                  entityType: externalIdentity.entityType,
                  externalId: externalIdentity.externalId,
                },
              },
              update: { internalId: externalIdentity.internalId },
              create: {
                id: externalIdentity.id,
                provider: externalIdentity.provider,
                entityType: externalIdentity.entityType,
                externalId: externalIdentity.externalId,
                internalId: externalIdentity.internalId,
              },
            });
          }

          // D. Upsert PlayerClubs
          for (const pc of mappedPlayerClubs) {
            await tx.playerClub.upsert({
              where: {
                playerId_clubId_startYear: {
                  playerId: pc.playerId,
                  clubId: pc.clubId,
                  startYear: pc.startYear,
                },
              },
              update: {
                startDate: pc.startDate,
                endDate: pc.endDate,
                endYear: pc.endYear,
                shirtNumber: pc.shirtNumber,
                isCurrent: pc.isCurrent,
              },
              create: {
                id: pc.id,
                playerId: pc.playerId,
                clubId: pc.clubId,
                startDate: pc.startDate,
                endDate: pc.endDate,
                startYear: pc.startYear,
                endYear: pc.endYear,
                shirtNumber: pc.shirtNumber,
                isCurrent: pc.isCurrent,
              },
            });
          }

          // E. Upsert Transfers
          for (const t of mappedTransfers) {
            await tx.transfer.upsert({
              where: { id: t.id },
              update: {
                playerId: t.playerId,
                fromClubId: t.fromClubId,
                toClubId: t.toClubId,
                transferDate: t.transferDate,
                transferYear: t.transferYear,
                feeAmount: t.fee?.amount ?? null,
                feeCurrency: t.fee?.currency ?? "EUR",
                isLoan: t.isLoan,
                isFree: t.isFree,
              },
              create: {
                id: t.id,
                playerId: t.playerId,
                fromClubId: t.fromClubId,
                toClubId: t.toClubId,
                transferDate: t.transferDate,
                transferYear: t.transferYear,
                feeAmount: t.fee?.amount ?? null,
                feeCurrency: t.fee?.currency ?? "EUR",
                isLoan: t.isLoan,
                isFree: t.isFree,
              },
            });
          }

          // F. Upsert DataRelease
          await tx.dataRelease.upsert({
            where: { version: data.manifest.release_version },
            update: {
              dataDate: new Date(data.manifest.data_date),
              sourceProvider: data.manifest.source_provider,
              sourceVersion: data.manifest.source_version || null,
              playerCount: mappedPlayers.length,
              clubCount: mappedClubs.length,
              transferCount: mappedTransfers.length,
              countryCount: mappedCountries.length,
              status: "ACTIVE",
              notes: data.manifest.notes || null,
              checksum,
            },
            create: {
              version: data.manifest.release_version,
              dataDate: new Date(data.manifest.data_date),
              sourceProvider: data.manifest.source_provider,
              sourceVersion: data.manifest.source_version || null,
              playerCount: mappedPlayers.length,
              clubCount: mappedClubs.length,
              transferCount: mappedTransfers.length,
              countryCount: mappedCountries.length,
              status: "ACTIVE",
              notes: data.manifest.notes || null,
              checksum,
            },
          });
        });
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        return {
          success: false,
          stats: validation.stats,
          errors: [`[Database Transaction Failure] ${errorMsg}`],
          warnings: validation.warnings,
        };
      }
    }

    const now = new Date();
    const dataRelease: DataRelease = {
      id: data.manifest.release_version,
      version: data.manifest.release_version,
      dataDate: new Date(data.manifest.data_date),
      importedDate: now,
      sourceProvider: data.manifest.source_provider,
      sourceVersion: data.manifest.source_version || null,
      playerCount: mappedPlayers.length,
      clubCount: mappedClubs.length,
      transferCount: mappedTransfers.length,
      countryCount: mappedCountries.length,
      status: "ACTIVE",
      notes: data.manifest.notes || null,
      checksum,
      createdAt: now,
      updatedAt: now,
    };

    return {
      success: true,
      dataRelease,
      stats: {
        ...validation.stats,
        importedPlayerClubs: mappedPlayerClubs.length,
        importedTransfers: mappedTransfers.length,
      },
      errors: [],
      warnings: validation.warnings,
    };
  }
}
