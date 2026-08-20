/**
 * Media Asset Pipeline Module Entry Point
 * Authoritative exports for Domain, Application, and Infrastructure layers
 */

// Domain contracts & types
export type {
  AcquisitionFilter,
  CandidateSearchOptions,
  DownloadedMediaBuffer,
  DownloaderOptions,
  EntityTarget,
  IAssetStorage,
  IMediaAssetRegistry,
  IMediaDownloader,
  IMediaIdentityMatcher,
  IMediaLicenseVerifier,
  IMediaProcessor,
  IMediaSearchProvider,
  LicenseVerificationResult,
  ProcessedMediaVariants,
  StorageSaveResult,
} from "./domain/contracts";

export type {
  IdentityMatchScore,
  IdentityMatchSignal,
  ImageVariantInfo,
  MediaAssetKind,
  MediaCandidateItem,
  MediaEntityType,
  MediaPipelineStatus,
  MediaProvenanceRecord,
  PermittedLicenseType,
  VerifiedMediaLicense,
} from "./domain/value-objects";

// Infrastructure implementations
export { OpenverseSearchProvider, type OpenverseProviderConfig } from "./infrastructure/providers/openverse-search-provider";
export { WikimediaCommonsSearchProvider, type WikimediaProviderConfig } from "./infrastructure/providers/wikimedia-commons-search-provider";
export { StrictLicenseVerifier } from "./infrastructure/verification/strict-license-verifier";
export { MediaIdentityMatcher } from "./infrastructure/verification/identity-matcher";
export { SafeMediaDownloader } from "./infrastructure/downloader/safe-downloader";
export { SharpMediaProcessor } from "./infrastructure/processor/sharp-media-processor";
export { LocalFileAssetStorage } from "./infrastructure/storage/local-file-storage";
export { R2AssetStorage, createAssetStorageFromEnv, type R2StorageConfig } from "./infrastructure/storage/r2-asset-storage";
export { DualAssetStorage } from "./infrastructure/storage/dual-asset-storage";
export { JsonManifestMediaRegistry } from "./infrastructure/persistence/json-manifest-media-registry";

// Application layer
export {
  MediaAcquisitionService,
  type AcquireOptions,
  type AcquisitionReportStats,
  type ProviderCoverageStats,
} from "./application/media-acquisition-service";
export { MediaResolver, mediaResolver, type MediaVariantOptions, type ResolvedMediaAsset } from "./application/media-resolver";
