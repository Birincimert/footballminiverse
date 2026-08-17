/**
 * Local Filesystem Asset Storage Implementation
 * Stores media assets under public/media/ with deterministic entity paths
 */

import * as fs from "fs/promises";
import * as path from "path";
import type { IAssetStorage, StorageSaveResult } from "../../domain/contracts";

export class LocalFileAssetStorage implements IAssetStorage {
  public readonly storageName = "local-filesystem";
  private readonly baseDir: string;
  private readonly publicUrlPrefix: string;

  constructor(options: { baseDir?: string; publicUrlPrefix?: string } = {}) {
    this.baseDir = options.baseDir || path.resolve(process.cwd(), "public", "media");
    this.publicUrlPrefix = options.publicUrlPrefix || "/media";
  }

  private resolveSafePath(relativePath: string): string {
    const baseResolved = path.resolve(this.baseDir);
    const absolute = path.resolve(baseResolved, relativePath);

    const rel = path.relative(baseResolved, absolute);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      throw new Error(`Path traversal attempt detected: "${relativePath}" is outside base directory.`);
    }

    return absolute;
  }

  async save(relativePath: string, data: Buffer | string): Promise<StorageSaveResult> {
    const targetPath = this.resolveSafePath(relativePath);
    const parentDir = path.dirname(targetPath);

    await fs.mkdir(parentDir, { recursive: true });

    const buffer = typeof data === "string" ? Buffer.from(data, "utf8") : data;
    await fs.writeFile(targetPath, buffer);

    const cleanRelPath = path.relative(this.baseDir, targetPath).replace(/\\/g, "/");
    const publicUrl = `${this.publicUrlPrefix}/${cleanRelPath}`;

    return {
      relativePath: cleanRelPath,
      publicUrl,
      fileSizeBytes: buffer.length,
    };
  }

  async get(relativePath: string): Promise<Buffer | null> {
    try {
      const targetPath = this.resolveSafePath(relativePath);
      return await fs.readFile(targetPath);
    } catch {
      return null;
    }
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      const targetPath = this.resolveSafePath(relativePath);
      await fs.access(targetPath);
      return true;
    } catch {
      return false;
    }
  }

  async delete(relativePath: string): Promise<boolean> {
    try {
      const targetPath = this.resolveSafePath(relativePath);
      await fs.unlink(targetPath);
      return true;
    } catch {
      return false;
    }
  }

  getUrl(relativePath: string): string {
    const cleanRelPath = path.normalize(relativePath).replace(/\\/g, "/").replace(/^\/+/, "");
    return `${this.publicUrlPrefix}/${cleanRelPath}`;
  }
}
