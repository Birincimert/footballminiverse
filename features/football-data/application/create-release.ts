/**
 * Create DataRelease Application Use Case
 */

import type { DataRelease } from "../domain/entities";
import { DataReleaseError } from "../domain/errors";
import type { IDataReleaseRepository } from "../domain/repository-contracts";
import type { DataReleaseStatus } from "../domain/value-objects";

export interface CreateReleaseInput {
  version: string;
  dataDate: Date;
  sourceProvider: string;
  sourceVersion?: string | null;
  playerCount: number;
  clubCount: number;
  transferCount: number;
  countryCount: number;
  status?: DataReleaseStatus;
  notes?: string | null;
  previousReleaseId?: string | null;
  checksum?: string | null;
}

export class CreateDataReleaseUseCase {
  private readonly releaseRepo: IDataReleaseRepository;

  constructor(releaseRepo: IDataReleaseRepository) {
    this.releaseRepo = releaseRepo;
  }

  async execute(input: CreateReleaseInput): Promise<DataRelease> {
    const existing = await this.releaseRepo.getByVersion(input.version);
    if (existing) {
      throw new DataReleaseError(`DataRelease with version '${input.version}' already exists.`);
    }

    const previous = input.previousReleaseId
      ? await this.releaseRepo.getByVersion(input.previousReleaseId)
      : await this.releaseRepo.getLatestActive();

    return this.releaseRepo.create({
      version: input.version,
      dataDate: input.dataDate,
      importedDate: new Date(),
      sourceProvider: input.sourceProvider,
      sourceVersion: input.sourceVersion || null,
      playerCount: input.playerCount,
      clubCount: input.clubCount,
      transferCount: input.transferCount,
      countryCount: input.countryCount,
      status: input.status || "ACTIVE",
      notes: input.notes || null,
      previousReleaseId: previous?.id || null,
      checksum: input.checksum || null,
    });
  }
}
