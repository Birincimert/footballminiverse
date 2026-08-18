/**
 * Dual Asset Storage Implementation (Local Filesystem + Cloudflare R2)
 * Synchronizes writes to both local disk (for dev/offline caching) and Cloudflare R2 bucket.
 * Authoritative source: docs/handbook/04_ARCHITECTURE.md and 10_DATA_PROVIDER_ARCHITECTURE.md
 */

import type { IAssetStorage, StorageSaveResult } from "../../domain/contracts";
import { LocalFileAssetStorage } from "./local-file-storage";
import { R2AssetStorage } from "./r2-asset-storage";

export class DualAssetStorage implements IAssetStorage {
  public readonly storageName = "dual-local-r2";
  private readonly localStorage: LocalFileAssetStorage;
  private readonly r2Storage: R2AssetStorage;
  private readonly hasR2: boolean;

  constructor(options?: { localStorage?: LocalFileAssetStorage; r2Storage?: R2AssetStorage }) {
    this.localStorage = options?.localStorage || new LocalFileAssetStorage();
    this.r2Storage = options?.r2Storage || new R2AssetStorage();
    this.hasR2 = Boolean(process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
  }

  public getUrl(relativePath: string): string {
    if (this.hasR2) {
      return this.r2Storage.getUrl(relativePath);
    }
    return this.localStorage.getUrl(relativePath);
  }
  async save(relativePath: string, data: Buffer | string, contentType?: string): Promise<StorageSaveResult> {
    const localResult = await this.localStorage.save(relativePath, data);

    if (this.hasR2) {
      try {
        const r2Result = await this.r2Storage.save(relativePath, data, contentType);
        return {
          relativePath: r2Result.relativePath,
          publicUrl: r2Result.publicUrl,
          fileSizeBytes: r2Result.fileSizeBytes,
        };
      } catch (err: unknown) {
        console.warn(
          `[DualAssetStorage] Non-fatal R2 upload warning for "${relativePath}": ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }

    return localResult;
  }

  async get(relativePath: string): Promise<Buffer | null> {
    const localData = await this.localStorage.get(relativePath);
    if (localData) {
      return localData;
    }
    if (this.hasR2) {
      return this.r2Storage.get(relativePath);
    }
    return null;
  }

  async exists(relativePath: string): Promise<boolean> {
    const localExists = await this.localStorage.exists(relativePath);
    if (localExists) {
      return true;
    }
    if (this.hasR2) {
      return this.r2Storage.exists(relativePath);
    }
    return false;
  }

  async delete(relativePath: string): Promise<boolean> {
    const localDel = await this.localStorage.delete(relativePath);
    let r2Del = true;
    if (this.hasR2) {
      r2Del = await this.r2Storage.delete(relativePath);
    }
    return localDel && r2Del;
  }
}
