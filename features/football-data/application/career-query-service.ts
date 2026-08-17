/**
 * Career Query Application Service
 * Coordinates player career resolution across repositories.
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { IPlayerRepository, ITransferRepository, IMatchRepository } from "../domain/repository-contracts";
import type { PlayerCareer } from "../domain/value-objects";
import { CareerResolver } from "../domain/services/career-resolver";

export class CareerQueryService {
  private readonly playerRepo: IPlayerRepository;
  private readonly transferRepo: ITransferRepository;
  private readonly matchRepo?: IMatchRepository;

  constructor(
    playerRepo: IPlayerRepository,
    transferRepo: ITransferRepository,
    matchRepo?: IMatchRepository
  ) {
    this.playerRepo = playerRepo;
    this.transferRepo = transferRepo;
    this.matchRepo = matchRepo;
  }

  async getPlayerCareer(playerId: string): Promise<PlayerCareer | null> {
    if (!playerId) return null;

    const [player, clubHistory, transfers, appearances] = await Promise.all([
      this.playerRepo.getById(playerId),
      this.playerRepo.getClubHistory(playerId),
      this.transferRepo.getByPlayer(playerId),
      this.matchRepo ? this.matchRepo.getAppearancesByPlayer(playerId, 100, 0) : Promise.resolve([]),
    ]);

    if (!player) return null;

    return CareerResolver.resolve({
      player,
      clubHistory,
      transfers,
      appearances,
    });
  }
}
