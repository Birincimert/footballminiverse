/**
 * Get Release Stats Application Use Case
 */

import type { DataRelease } from "../domain/entities";
import type { IDataReleaseRepository } from "../domain/repository-contracts";

export interface PlatformReleaseSummary {
  activeRelease: DataRelease | null;
  totalReleases: number;
  releases: DataRelease[];
}

export class GetReleaseStatsUseCase {
  private readonly releaseRepo: IDataReleaseRepository;

  constructor(releaseRepo: IDataReleaseRepository) {
    this.releaseRepo = releaseRepo;
  }

  async execute(): Promise<PlatformReleaseSummary> {
    const activeRelease = await this.releaseRepo.getLatestActive();
    const releases = await this.releaseRepo.getAll();

    return {
      activeRelease,
      totalReleases: releases.length,
      releases,
    };
  }
}
