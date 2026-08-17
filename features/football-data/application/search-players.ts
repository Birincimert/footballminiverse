/**
 * Search Players Application Use Case
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { IPlayerRepository, PlayerSearchOptions, PlayerSearchResult } from "../domain/repository-contracts";

export class SearchPlayersUseCase {
  private readonly playerRepo: IPlayerRepository;

  constructor(playerRepo: IPlayerRepository) {
    this.playerRepo = playerRepo;
  }

  async execute(query: string, options?: PlayerSearchOptions): Promise<PlayerSearchResult[]> {
    return this.playerRepo.search(query, options);
  }
}
