/**
 * Prisma Player Valuation Repository Implementation
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import type { PlayerValuation as PrismaPlayerValuation, PrismaClient } from "@prisma/client";
import type { PlayerValuation } from "../../domain/entities";
import type { IPlayerValuationRepository } from "../../domain/repository-contracts";

export class PrismaPlayerValuationRepository implements IPlayerValuationRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private mapValuation(r: PrismaPlayerValuation): PlayerValuation {
    return {
      id: r.id,
      playerId: r.playerId,
      valuationDate: r.valuationDate,
      marketValue: {
        amount: r.valuationAmount,
        currency: r.currency || "EUR",
      },
      createdAt: r.createdAt,
    };
  }

  async getByPlayer(playerId: string): Promise<PlayerValuation[]> {
    const records = await this.db.playerValuation.findMany({
      where: { playerId },
      orderBy: { valuationDate: "asc" },
    });

    return records.map((r) => this.mapValuation(r));
  }

  async getLatestByPlayer(playerId: string): Promise<PlayerValuation | null> {
    const record = await this.db.playerValuation.findFirst({
      where: { playerId },
      orderBy: { valuationDate: "desc" },
    });

    if (!record) return null;
    return this.mapValuation(record);
  }

  async getHighestByPlayer(playerId: string): Promise<PlayerValuation | null> {
    const record = await this.db.playerValuation.findFirst({
      where: { playerId },
      orderBy: { valuationAmount: "desc" },
    });

    if (!record) return null;
    return this.mapValuation(record);
  }

  async getValuationNearDate(playerId: string, targetDate: Date): Promise<PlayerValuation | null> {
    // 1. Try finding latest valuation on or before the target date
    const beforeRecord = await this.db.playerValuation.findFirst({
      where: {
        playerId,
        valuationDate: { lte: targetDate },
      },
      orderBy: { valuationDate: "desc" },
    });

    if (beforeRecord) return this.mapValuation(beforeRecord);

    // 2. Fallback to earliest known valuation if targetDate is before first recorded valuation
    const afterRecord = await this.db.playerValuation.findFirst({
      where: {
        playerId,
        valuationDate: { gte: targetDate },
      },
      orderBy: { valuationDate: "asc" },
    });

    if (afterRecord) return this.mapValuation(afterRecord);

    return null;
  }
}
