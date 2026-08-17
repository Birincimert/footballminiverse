/**
 * Get Eligible Players Application Use Case
 */

import type { Player } from "../domain/entities";
import type { IPlayerRepository, PlayerEligibilityFilter } from "../domain/repository-contracts";

export class GetEligiblePlayersUseCase {
  private readonly playerRepo: IPlayerRepository;

  constructor(playerRepo: IPlayerRepository) {
    this.playerRepo = playerRepo;
  }

  async execute(filter: PlayerEligibilityFilter, limit?: number): Promise<Player[]> {
    return this.playerRepo.getEligiblePlayers(filter, limit);
  }
}
