/**
 * Media Acquisition Service Application Layer
 * Coordinates multi-provider searching, strict license verification, identity matching,
 * candidate ranking (CC0 > PDM > score > quality), safe downloading, Sharp processing,
 * deduplication, deterministic storage, and registry
 */

import type {
  EntityTarget,
  IAssetStorage,
  IMediaAssetRegistry,
  IMediaDownloader,
  IMediaIdentityMatcher,
  IMediaLicenseVerifier,
  IMediaProcessor,
  IMediaSearchProvider,
} from "../domain/contracts";
import type {
  MediaAssetKind,
  MediaCandidateItem,
  MediaEntityType,
  MediaPipelineStatus,
  MediaProvenanceRecord,
  VerifiedMediaLicense,
} from "../domain/value-objects";

export interface ProviderCoverageStats {
  searchedCount: number;
  foundCandidatesCount: number;
  licenseOkCount: number;
  identityOkCount: number;
  readyCount: number;
}

export interface CandidateTelemetry {
  candidatesDiscovered: number;
  candidatesWithCC0: number;
  candidatesWithPDM: number;
  candidatesRejectedByLicense: number;
  candidatesRejectedByIdentity: number;
  openverseCandidates: number;
  wikimediaCandidates: number;
  duplicateCandidates: number;
  strongMatchesCount: number;
  eligibleMatchesCount: number;
  needsReviewMatchesCount: number;
  rejectedMatchesCount: number;
}

export interface AcquisitionReportStats {
  requestedCount: number;
  processedCount: number;
  readyCount: number;
  needsReviewCount: number;
  noLicenseCount: number;
  rejectedCount: number;
  failedCount: number;
  skippedAlreadyReadyCount: number;
  duplicateCount: number;
  totalStorageBytes: number;
  licenseDistribution: Record<string, number>;
  sourceDistribution: Record<string, number>;
  providerStats: Record<string, ProviderCoverageStats>;
  telemetry: CandidateTelemetry;
  startedAt: Date;
  completedAt: Date;
}

export interface AcquireOptions {
  limit?: number;
  offset?: number;
  resume?: boolean;
  force?: boolean;
  dryRun?: boolean;
  provider?: "openverse" | "wikimedia" | "all";
  retryFailed?: boolean;
  onProgress?: (index: number, total: number, entity: EntityTarget, status: MediaPipelineStatus, message: string) => void;
}

interface RankedCandidate {
  candidate: MediaCandidateItem;
  license: VerifiedMediaLicense;
  identityScore: number;
  isMatch: boolean;
  needsReview: boolean;
  rankScore: number;
}

export interface EntityAcquisitionResult {
  status: MediaPipelineStatus;
  record?: MediaProvenanceRecord;
  reason?: string;
  providerUsed?: string;
  telemetry?: {
    candidatesDiscovered: number;
    openverseCount: number;
    wikimediaCount: number;
    duplicateCount: number;
    cc0Count: number;
    pdmCount: number;
    licenseRejectedCount: number;
    identityRejectedCount: number;
    strongMatches: number;
    eligibleMatches: number;
    needsReviewMatches: number;
    rejectedMatches: number;
    bestScore: number;
    bestRank: number;
  };
}

export class MediaAcquisitionService {
  private readonly searchProviders: IMediaSearchProvider[];

  constructor(
    searchProviders: IMediaSearchProvider | IMediaSearchProvider[],
    private readonly licenseVerifier: IMediaLicenseVerifier,
    private readonly identityMatcher: IMediaIdentityMatcher,
    private readonly downloader: IMediaDownloader,
    private readonly processor: IMediaProcessor,
    private readonly storage: IAssetStorage,
    private readonly registry: IMediaAssetRegistry
  ) {
    this.searchProviders = Array.isArray(searchProviders) ? searchProviders : [searchProviders];
  }

  private getAssetKind(entityType: MediaEntityType): MediaAssetKind {
    switch (entityType) {
      case "PLAYER":
        return "PLAYER_PORTRAIT";
      case "CLUB":
        return "CLUB_LOGO";
      case "NATIONAL_TEAM":
        return "NATIONAL_TEAM_EMBLEM";
      case "COUNTRY":
        return "COUNTRY_FLAG";
      case "COMPETITION":
        return "COMPETITION_LOGO";
      default:
        return "PLAYER_PORTRAIT";
    }
  }

  private getDeterministicRelativePath(entity: EntityTarget, assetKind: MediaAssetKind, variantSuffix = ""): string {
    const safeEntityId = entity.entityId.replace(/[^a-zA-Z0-9_\-]/g, "_");
    switch (entity.entityType) {
      case "PLAYER":
        return `football/players/${safeEntityId}/portrait${variantSuffix}.webp`;
      case "CLUB":
        return `football/clubs/${safeEntityId}/logo${variantSuffix}.webp`;
      case "NATIONAL_TEAM":
        return `football/national-teams/${safeEntityId}/emblem${variantSuffix}.webp`;
      case "COUNTRY":
        return `football/countries/${safeEntityId}/flag${variantSuffix}.webp`;
      case "COMPETITION":
        return `football/competitions/${safeEntityId}/logo${variantSuffix}.webp`;
      default:
        return `football/misc/${safeEntityId}/asset${variantSuffix}.webp`;
    }
  }

  private getActiveProviders(filter?: "openverse" | "wikimedia" | "all"): IMediaSearchProvider[] {
    if (!filter || filter === "all") {
      return this.searchProviders;
    }
    return this.searchProviders.filter((p) => p.providerName.toLowerCase() === filter.toLowerCase());
  }

  public buildSearchQueries(entity: EntityTarget): string[] {
    const queries: string[] = [];
    const seen = new Set<string>();

    const addQuery = (q: string) => {
      const clean = q.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        queries.push(clean);
      }
    };

    if (entity.entityType === "PLAYER") {
      // 1. Primary: Exact name + football
      addQuery(`${entity.name} football`);
      // 2. Exact player name
      addQuery(entity.name);
      // 3. Player name + footballer
      addQuery(`${entity.name} footballer`);
      // 4. Player name + nationality/country
      if (entity.countryName) {
        addQuery(`${entity.name} ${entity.countryName}`);
      }
      // 5. Player name + known club
      if (entity.clubName) {
        addQuery(`${entity.name} ${entity.clubName}`);
      }
      // 6. Player name + football player
      addQuery(`${entity.name} football player`);

      if (entity.alternateNames) {
        for (const alt of entity.alternateNames) {
          if (alt && alt !== entity.name) {
            addQuery(`${alt} football`);
            addQuery(alt);
          }
        }
      }
    } else if (entity.entityType === "CLUB") {
      addQuery(`${entity.name} logo`);
      addQuery(`${entity.name} crest`);
      addQuery(`${entity.name} football`);
      if (!entity.name.toLowerCase().includes("fc") && !entity.name.toLowerCase().includes("cf")) {
        addQuery(`${entity.name} FC`);
      }
      addQuery(entity.name);
      if (entity.alternateNames) {
        for (const alt of entity.alternateNames) {
          if (alt && alt !== entity.name) {
            addQuery(`${alt} logo`);
            addQuery(`${alt} crest`);
          }
        }
      }
    } else if (entity.entityType === "COUNTRY" || entity.entityType === "NATIONAL_TEAM") {
      addQuery(`Flag of ${entity.name}`);
      addQuery(`${entity.name} flag`);
      addQuery(`${entity.name} national football team`);
      addQuery(entity.name);
    } else if (entity.entityType === "COMPETITION") {
      addQuery(`${entity.name} logo`);
      addQuery(`${entity.name} tournament`);
      addQuery(`Emblem of ${entity.name}`);
      addQuery(entity.name);
    } else {
      addQuery(entity.name);
    }

    return queries;
  }

  async acquireEntityMedia(
    entity: EntityTarget,
    options: { dryRun?: boolean; force?: boolean; provider?: "openverse" | "wikimedia" | "all" } = {}
  ): Promise<EntityAcquisitionResult> {
    const assetKind = this.getAssetKind(entity.entityType);

    // 1. Check existing registry
    const existing = await this.registry.getByEntity(entity.entityType, entity.entityId, assetKind);
    if (existing && existing.status === "READY" && !options.force) {
      return {
        status: "READY",
        record: existing,
        reason: "Already exists and verified",
        providerUsed: existing.license.provider,
      };
    }

    // 2. Build targeted search queries
    const allQueries = this.buildSearchQueries(entity);
    const primaryQueries = allQueries.slice(0, 2);
    const secondaryQueries = allQueries.slice(2);

    const activeProviders = this.getActiveProviders(options.provider);
    const candidateMap = new Map<string, MediaCandidateItem>();
    const seenUrls = new Map<string, string>(); // url -> provider
    let duplicateCandidatesCount = 0;

    const executeQueries = async (queries: string[]) => {
      for (const prov of activeProviders) {
        for (const q of queries) {
          try {
            const results = await prov.searchCandidates(q, {
              limit: 10,
              entityType: entity.entityType,
            });
            for (const item of results) {
              const compositeKey = `${item.provider}-${item.id}`;
              if (!candidateMap.has(compositeKey)) {
                candidateMap.set(compositeKey, item);
                if (seenUrls.has(item.url) && seenUrls.get(item.url) !== item.provider) {
                  duplicateCandidatesCount++;
                } else {
                  seenUrls.set(item.url, item.provider);
                }
              }
            }
          } catch (err: unknown) {
            console.warn(
              `[AcquisitionService] Search query "${q}" on provider "${prov.providerName}" failed: ${
                err instanceof Error ? err.message : String(err)
              }`
            );
          }
        }
      }
    };

    // Step 1: Execute primary queries
    await executeQueries(primaryQueries);

    const evaluateCandidates = () => {
      const candidates = Array.from(candidateMap.values());
      const ranked: RankedCandidate[] = [];
      let ovCount = 0;
      let wmCount = 0;
      let cc0 = 0;
      let pdm = 0;
      let licRej = 0;
      let identRej = 0;
      let strong = 0;
      let eligible = 0;
      let review = 0;
      let rejected = 0;
      let bestScore = 0;
      let bestRank = 0;

      for (const cand of candidates) {
        if (cand.provider === "openverse") ovCount++;
        if (cand.provider === "wikimedia") wmCount++;

        const licenseCheck = this.licenseVerifier.verifyLicense(cand);
        if (!licenseCheck.isValid || !licenseCheck.license) {
          licRej++;
          continue;
        }

        if (licenseCheck.license.licenseType === "CC0") cc0++;
        if (licenseCheck.license.licenseType === "PDM") pdm++;

        const matchCheck = this.identityMatcher.matchCandidate(entity, cand);
        const score = matchCheck.totalScore;
        if (score > bestScore) bestScore = score;

        if (score >= 0.85) strong++;
        else if (score >= 0.75) eligible++;
        else if (score >= 0.40) review++;
        else rejected++;

        if (!matchCheck.isMatch && !matchCheck.needsReview) {
          identRej++;
          continue;
        }

        let rank = licenseCheck.license.licenseType === "CC0" ? 100.0 : 50.0;
        rank += matchCheck.totalScore * 50.0;
        const width = cand.width || 0;
        const height = cand.height || 0;
        const minDimension = Math.min(width, height);
        if (minDimension >= 512) rank += 15.0;
        else if (minDimension >= 256) rank += 8.0;
        if (cand.creator) rank += 5.0;
        if (cand.foreignLandingUrl) rank += 5.0;

        if (rank > bestRank) bestRank = rank;

        ranked.push({
          candidate: cand,
          license: licenseCheck.license,
          identityScore: matchCheck.totalScore,
          isMatch: matchCheck.isMatch,
          needsReview: matchCheck.needsReview,
          rankScore: rank,
        });
      }

      ranked.sort((a, b) => b.rankScore - a.rankScore);

      return {
        candidates,
        ranked,
        telemetry: {
          candidatesDiscovered: candidates.length,
          openverseCount: ovCount,
          wikimediaCount: wmCount,
          duplicateCount: duplicateCandidatesCount,
          cc0Count: cc0,
          pdmCount: pdm,
          licenseRejectedCount: licRej,
          identityRejectedCount: identRej,
          strongMatches: strong,
          eligibleMatches: eligible,
          needsReviewMatches: review,
          rejectedMatches: rejected,
          bestScore,
          bestRank,
        },
      };
    };

    let evaluation = evaluateCandidates();

    // If no matching candidates found and secondary queries exist, run query expansion
    if (evaluation.ranked.filter((r) => r.isMatch).length === 0 && secondaryQueries.length > 0) {
      await executeQueries(secondaryQueries);
      evaluation = evaluateCandidates();
    }

    const { candidates: allCandidates, ranked: rankedCandidates, telemetry } = evaluation;

    if (allCandidates.length === 0) {
      return {
        status: "NO_LICENSE_FOUND",
        reason: "No candidate media items found across active providers with CC0/PDM filters",
        telemetry,
      };
    }

    // Pick top verified match
    const bestMatch = rankedCandidates.find((r) => r.isMatch);
    const hasNeedsReviewCandidate = rankedCandidates.some((r) => r.needsReview);

    if (!bestMatch) {
      if (hasNeedsReviewCandidate) {
        const topReview = rankedCandidates.find((r) => r.needsReview);
        return {
          status: "NEEDS_REVIEW",
          reason: topReview
            ? `Candidate "${topReview.candidate.title}" scored ${topReview.identityScore.toFixed(2)}: requires manual review`
            : "Candidate requires manual review",
          telemetry,
        };
      }
      return {
        status: "NO_LICENSE_FOUND",
        reason: "No candidate passed both strict CC0/PDM license verification and identity matching",
        telemetry,
      };
    }

    const bestCandidate = bestMatch.candidate;
    const verifiedLicense = bestMatch.license;

    if (options.dryRun) {
      return {
        status: "READY",
        reason: `[DRY-RUN] Would acquire "${bestCandidate.title}" (${verifiedLicense.licenseType}) from ${verifiedLicense.provider} [Rank: ${bestMatch.rankScore.toFixed(1)}]`,
        providerUsed: verifiedLicense.provider,
        telemetry,
      };
    }

    // Safe Download
    let downloadedBuffer;
    try {
      downloadedBuffer = await this.downloader.download(bestCandidate.url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        status: "FAILED",
        reason: `Image download failed from ${bestCandidate.url}: ${msg}`,
        providerUsed: verifiedLicense.provider,
        telemetry,
      };
    }

    // Sharp Image Processing & Normalization
    let processed;
    try {
      processed = await this.processor.processImage(downloadedBuffer.buffer, assetKind);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        status: "FAILED",
        reason: `Image processing failed: ${msg}`,
        providerUsed: verifiedLicense.provider,
        telemetry,
      };
    }

    // Deterministic File Storage
    const primaryRelPath = this.getDeterministicRelativePath(entity, assetKind);
    const thumbRelPath = this.getDeterministicRelativePath(entity, assetKind, "-128");
    const mediumRelPath = this.getDeterministicRelativePath(entity, assetKind, "-256");
    const largeRelPath = this.getDeterministicRelativePath(entity, assetKind, "-512");

    const primarySave = await this.storage.save(primaryRelPath, processed.mediumBuffer);
    const thumbSave = await this.storage.save(thumbRelPath, processed.thumbBuffer);
    const mediumSave = await this.storage.save(mediumRelPath, processed.mediumBuffer);
    const largeSave = await this.storage.save(largeRelPath, processed.largeBuffer);

    const now = new Date();
    const provenanceRecord: MediaProvenanceRecord = {
      id: `${entity.entityType.toLowerCase()}-${entity.entityId}-${assetKind.toLowerCase()}`,
      entityType: entity.entityType,
      entityId: entity.entityId,
      assetKind,
      status: "READY",
      license: verifiedLicense,
      originalUrl: bestCandidate.url,
      downloadedAt: now,
      processedAt: now,
      verifiedAt: verifiedLicense.verifiedAt,
      sha256Hash: downloadedBuffer.sha256Hash,
      sourceWidth: processed.sourceWidth,
      sourceHeight: processed.sourceHeight,
      sourceMimeType: processed.sourceMimeType,
      variants: {
        thumb: {
          size: 128,
          relativePath: thumbSave.relativePath,
          publicUrl: thumbSave.publicUrl,
          width: 128,
          height: 128,
          fileSizeBytes: thumbSave.fileSizeBytes,
          mimeType: "image/webp",
        },
        medium: {
          size: 256,
          relativePath: mediumSave.relativePath,
          publicUrl: mediumSave.publicUrl,
          width: 256,
          height: 256,
          fileSizeBytes: mediumSave.fileSizeBytes,
          mimeType: "image/webp",
        },
        large: {
          size: 512,
          relativePath: largeSave.relativePath,
          publicUrl: largeSave.publicUrl,
          width: 512,
          height: 512,
          fileSizeBytes: largeSave.fileSizeBytes,
          mimeType: "image/webp",
        },
      },
      primaryRelativePath: primarySave.relativePath,
      primaryPublicUrl: primarySave.publicUrl,
      createdAt: now,
      updatedAt: now,
    };

    // Register provenance manifest
    await this.registry.save(provenanceRecord);

    return {
      status: "READY",
      record: provenanceRecord,
      providerUsed: verifiedLicense.provider,
      telemetry,
    };
  }

  async acquireBatch(
    entities: EntityTarget[],
    options: AcquireOptions = {}
  ): Promise<AcquisitionReportStats> {
    const startedAt = new Date();
    const providerStats: Record<string, ProviderCoverageStats> = {};

    for (const p of this.getActiveProviders(options.provider)) {
      providerStats[p.providerName] = {
        searchedCount: 0,
        foundCandidatesCount: 0,
        licenseOkCount: 0,
        identityOkCount: 0,
        readyCount: 0,
      };
    }

    const telemetry: CandidateTelemetry = {
      candidatesDiscovered: 0,
      candidatesWithCC0: 0,
      candidatesWithPDM: 0,
      candidatesRejectedByLicense: 0,
      candidatesRejectedByIdentity: 0,
      openverseCandidates: 0,
      wikimediaCandidates: 0,
      duplicateCandidates: 0,
      strongMatchesCount: 0,
      eligibleMatchesCount: 0,
      needsReviewMatchesCount: 0,
      rejectedMatchesCount: 0,
    };

    const stats: AcquisitionReportStats = {
      requestedCount: entities.length,
      processedCount: 0,
      readyCount: 0,
      needsReviewCount: 0,
      noLicenseCount: 0,
      rejectedCount: 0,
      failedCount: 0,
      skippedAlreadyReadyCount: 0,
      duplicateCount: 0,
      totalStorageBytes: 0,
      licenseDistribution: {},
      sourceDistribution: {},
      providerStats,
      telemetry,
      startedAt,
      completedAt: startedAt,
    };

    const offset = options.offset || 0;
    const limit = options.limit || entities.length;
    const targetSlice = entities.slice(offset, offset + limit);

    for (let i = 0; i < targetSlice.length; i++) {
      const entity = targetSlice[i];
      const assetKind = this.getAssetKind(entity.entityType);

      if (options.resume && !options.force) {
        const existing = await this.registry.getByEntity(entity.entityType, entity.entityId, assetKind);
        if (existing && existing.status === "READY") {
          stats.skippedAlreadyReadyCount++;
          stats.readyCount++;
          if (options.onProgress) {
            options.onProgress(i + 1, targetSlice.length, entity, "READY", `Skipped: already READY (${existing.license.provider})`);
          }
          continue;
        }
      }

      stats.processedCount++;
      const result = await this.acquireEntityMedia(entity, {
        dryRun: options.dryRun,
        force: options.force,
        provider: options.provider,
      });

      if (result.telemetry) {
        telemetry.candidatesDiscovered += result.telemetry.candidatesDiscovered;
        telemetry.openverseCandidates += result.telemetry.openverseCount;
        telemetry.wikimediaCandidates += result.telemetry.wikimediaCount;
        telemetry.duplicateCandidates += result.telemetry.duplicateCount;
        telemetry.candidatesWithCC0 += result.telemetry.cc0Count;
        telemetry.candidatesWithPDM += result.telemetry.pdmCount;
        telemetry.candidatesRejectedByLicense += result.telemetry.licenseRejectedCount;
        telemetry.candidatesRejectedByIdentity += result.telemetry.identityRejectedCount;
        telemetry.strongMatchesCount += result.telemetry.strongMatches;
        telemetry.eligibleMatchesCount += result.telemetry.eligibleMatches;
        telemetry.needsReviewMatchesCount += result.telemetry.needsReviewMatches;
        telemetry.rejectedMatchesCount += result.telemetry.rejectedMatches;
      }

      if (result.providerUsed && providerStats[result.providerUsed]) {
        providerStats[result.providerUsed].searchedCount++;
      }

      switch (result.status) {
        case "READY":
          stats.readyCount++;
          if (result.providerUsed && providerStats[result.providerUsed]) {
            providerStats[result.providerUsed].readyCount++;
          }
          if (result.record) {
            const licType = result.record.license.licenseType;
            stats.licenseDistribution[licType] = (stats.licenseDistribution[licType] || 0) + 1;
            const src = result.record.license.source;
            stats.sourceDistribution[src] = (stats.sourceDistribution[src] || 0) + 1;
            const size =
              (result.record.variants.thumb?.fileSizeBytes || 0) +
              (result.record.variants.medium?.fileSizeBytes || 0) +
              (result.record.variants.large?.fileSizeBytes || 0);
            stats.totalStorageBytes += size;
          }
          break;
        case "NEEDS_REVIEW":
          stats.needsReviewCount++;
          break;
        case "NO_LICENSE_FOUND":
          stats.noLicenseCount++;
          break;
        case "REJECTED":
          stats.rejectedCount++;
          break;
        case "FAILED":
          stats.failedCount++;
          break;
        default:
          break;
      }

      if (options.onProgress) {
        options.onProgress(
          i + 1,
          targetSlice.length,
          entity,
          result.status,
          result.reason || `Acquired via ${result.providerUsed || "provider"}`
        );
      }
    }

    stats.completedAt = new Date();
    return stats;
  }
}

