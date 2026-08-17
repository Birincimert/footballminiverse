/**
 * Prisma Transfer Repository Implementation
 */

import type {
  Club as PrismaClub,
  Player as PrismaPlayer,
  PrismaClient,
  Transfer as PrismaTransfer,
} from "@prisma/client";
import type { Transfer } from "../../domain/entities";
import type { ITransferRepository } from "../../domain/repository-contracts";
import type { PositionCategory, PreferredFoot } from "../../domain/value-objects";

type PrismaTransferWithRelations = PrismaTransfer & {
  player?: PrismaPlayer | null;
  fromClub?: PrismaClub | null;
  toClub?: PrismaClub | null;
};

export class PrismaTransferRepository implements ITransferRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private mapTransfer(r: PrismaTransferWithRelations): Transfer {
    return {
      id: r.id,
      playerId: r.playerId,
      player: r.player
        ? {
            id: r.player.id,
            slug: r.player.slug,
            fullName: r.player.fullName,
            displayName: r.player.displayName,
            nationalityId: r.player.nationalityId,
            preferredFoot: r.player.preferredFoot as PreferredFoot,
            positionCategory: r.player.positionCategory as PositionCategory,
            isRetired: r.player.isRetired,
            createdAt: r.player.createdAt,
            updatedAt: r.player.updatedAt,
          }
        : undefined,
      fromClubId: r.fromClubId,
      fromClub: r.fromClub
        ? {
            id: r.fromClub.id,
            name: r.fromClub.name,
            shortName: r.fromClub.shortName,
            countryId: r.fromClub.countryId,
            logoUrl: r.fromClub.logoUrl,
            createdAt: r.fromClub.createdAt,
            updatedAt: r.fromClub.updatedAt,
          }
        : null,
      toClubId: r.toClubId,
      toClub: r.toClub
        ? {
            id: r.toClub.id,
            name: r.toClub.name,
            shortName: r.toClub.shortName,
            countryId: r.toClub.countryId,
            logoUrl: r.toClub.logoUrl,
            createdAt: r.toClub.createdAt,
            updatedAt: r.toClub.updatedAt,
          }
        : undefined,
      transferDate: r.transferDate,
      transferYear: r.transferYear,
      fee: r.feeAmount != null ? { amount: r.feeAmount, currency: r.feeCurrency || "EUR" } : null,
      isLoan: r.isLoan,
      isFree: r.isFree,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  async getByPlayer(playerId: string): Promise<Transfer[]> {
    const records = await this.db.transfer.findMany({
      where: { playerId },
      include: {
        fromClub: true,
        toClub: true,
      },
      orderBy: { transferYear: "desc" },
    });

    return records.map((r) => this.mapTransfer(r));
  }

  async getByClub(clubId: string, limit: number = 20): Promise<Transfer[]> {
    const records = await this.db.transfer.findMany({
      where: {
        OR: [{ fromClubId: clubId }, { toClubId: clubId }],
      },
      include: {
        player: true,
        fromClub: true,
        toClub: true,
      },
      take: limit,
      orderBy: { transferYear: "desc" },
    });

    return records.map((r) => this.mapTransfer(r));
  }

  async getRecent(limit: number = 20): Promise<Transfer[]> {
    const records = await this.db.transfer.findMany({
      take: limit,
      include: {
        player: true,
        fromClub: true,
        toClub: true,
      },
      orderBy: [{ transferYear: "desc" }, { createdAt: "desc" }],
    });

    return records.map((r) => this.mapTransfer(r));
  }

  async count(): Promise<number> {
    return this.db.transfer.count();
  }
}
