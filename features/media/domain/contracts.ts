/**
 * Provider-Independent Media Pipeline Interfaces & Contracts
 * Following docs/handbook/04_ARCHITECTURE.md and 10_DATA_PROVIDER_ARCHITECTURE.md
 */

import type {
  IdentityMatchScore,
  MediaAssetKind,
  MediaCandidateItem,
  MediaEntityType,
  MediaPipelineStatus,
  MediaProvenanceRecord,
  VerifiedMediaLicense,
} from "./value-objects";

export interface CandidateSearchOptions {
  limit?: number;
  tags?: string[];
  entityType?: MediaEntityType;
}

export interface EntityTarget {
  entityType: MediaEntityType;
  entityId: string;
  name: string;
  alternateNames?: string[];
  clubName?: string;
  countryName?: string;
  countryCode?: string;
  birthYear?: number;
}

export interface IMediaSearchProvider {
  readonly providerName: string;
  searchCandidates(query: string, options?: CandidateSearchOptions): Promise<MediaCandidateItem[]>;
}

export interface LicenseVerificationResult {
  isValid: boolean;
  license?: VerifiedMediaLicense;
  rejectionReason?: string;
}

export interface IMediaLicenseVerifier {
  verifyLicense(candidate: MediaCandidateItem): LicenseVerificationResult;
}

export interface IMediaIdentityMatcher {
  matchCandidate(entity: EntityTarget, candidate: MediaCandidateItem): IdentityMatchScore;
}

export interface DownloadedMediaBuffer {
  buffer: Buffer;
  mimeType: string;
  sha256Hash: string;
  fileSizeBytes: number;
  originalUrl: string;
}

export interface DownloaderOptions {
  timeoutMs?: number;
  maxSizeBytes?: number;
  maxRetries?: number;
}

export interface IMediaDownloader {
  download(url: string, options?: DownloaderOptions): Promise<DownloadedMediaBuffer>;
}

export interface ProcessedMediaVariants {
  thumbBuffer: Buffer; // 128x128 webp
  mediumBuffer: Buffer; // 256x256 webp
  largeBuffer: Buffer; // 512x512 webp
  sourceWidth: number;
  sourceHeight: number;
  sourceMimeType: string;
}

export interface IMediaProcessor {
  processImage(inputBuffer: Buffer, assetKind: MediaAssetKind): Promise<ProcessedMediaVariants>;
  validateDecodability(inputBuffer: Buffer): Promise<{ width: number; height: number; format: string }>;
}

export interface StorageSaveResult {
  relativePath: string;
  publicUrl: string;
  fileSizeBytes: number;
}

export interface IAssetStorage {
  readonly storageName: string;
  save(relativePath: string, data: Buffer | string, contentType?: string): Promise<StorageSaveResult>;
  get(relativePath: string): Promise<Buffer | null>;
  exists(relativePath: string): Promise<boolean>;
  delete(relativePath: string): Promise<boolean>;
  getUrl(relativePath: string): string;
}

export interface AcquisitionFilter {
  entityType?: MediaEntityType;
  status?: MediaPipelineStatus;
  limit?: number;
  offset?: number;
}

export interface IMediaAssetRegistry {
  getById(id: string): Promise<MediaProvenanceRecord | null>;
  getByEntity(entityType: MediaEntityType, entityId: string, assetKind: MediaAssetKind): Promise<MediaProvenanceRecord | null>;
  save(record: MediaProvenanceRecord): Promise<void>;
  invalidate(id: string, reason: string): Promise<boolean>;
  getAll(filter?: AcquisitionFilter): Promise<MediaProvenanceRecord[]>;
  count(status?: MediaPipelineStatus): Promise<number>;
  delete(id: string): Promise<boolean>;
}
