/**
 * Market Value Query Application Service
 * Coordinates player valuation analytics.
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { IPlayerRepository, IPlayerValuationRepository } from "../domain/repository-contracts";
import type { PlayerMarketValueSummary } from "../domain/value-objects";
import { MarketValueEngine, type ValuationRangeStats } from "../domain/services/market-value-engine";
import type { PlayerValuation } from "../domain/entities";

export class MarketValueQueryService {
  private readonly playerRepo: IPlayerRepository;
  private readonly valuationRepo: IPlayerValuationRepository;

  constructor(playerRepo: IPlayerRepository, valuationRepo: IPlayerValuationRepository) {
    this.playerRepo = playerRepo;
    this.valuationRepo = valuationRepo;
  }

  async getPlayerMarketValueHistory(playerId: string): Promise<PlayerMarketValueSummary | null> {
    if (!playerId) return null;

    const [player, valuations] = await Promise.all([
      this.playerRepo.getById(playerId),
      this.valuationRepo.getByPlayer(playerId),
    ]);

    if (!player) return null;

    return MarketValueEngine.summarize(player, valuations);
  }

  async getValuationNearDate(playerId: string, targetDate: Date): Promise<PlayerValuation | null> {
    if (!playerId || !targetDate) return null;
    return this.valuationRepo.getValuationNearDate(playerId, targetDate);
  }

  async getValuationRangeStats(
    playerId: string,
    startDate: Date,
    endDate: Date
  ): Promise<ValuationRangeStats | null> {
    if (!playerId) return null;
    const valuations = await this.valuationRepo.getByPlayer(playerId);
    return MarketValueEngine.getStatsBetweenDates(valuations, startDate, endDate);
  }
}
