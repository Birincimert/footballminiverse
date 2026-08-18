/**
 * Cloudflare R2 / S3-Compatible Object Storage Implementation
 * Authoritative source: docs/handbook/04_ARCHITECTURE.md and 10_DATA_PROVIDER_ARCHITECTURE.md
 * Uses Node.js crypto for standard AWS Signature V4 authentication without external dependencies.
 */

import { createHash, createHmac } from "crypto";
import type { IAssetStorage, StorageSaveResult } from "../../domain/contracts";
import { LocalFileAssetStorage } from "./local-file-storage";

export interface R2StorageConfig {
  accountId?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  bucketName?: string;
  publicUrlPrefix?: string;
  endpoint?: string;
}

export class R2AssetStorage implements IAssetStorage {
  public readonly storageName = "cloudflare-r2";
  private readonly accountId: string;
  private readonly accessKeyId: string;
  private readonly secretAccessKey: string;
  private readonly bucketName: string;
  private readonly publicUrlPrefix: string;
  private readonly endpoint: string;

  constructor(config: R2StorageConfig = {}) {
    this.accountId = config.accountId || process.env.R2_ACCOUNT_ID || "";
    this.accessKeyId = config.accessKeyId || process.env.R2_ACCESS_KEY_ID || "";
    this.secretAccessKey = config.secretAccessKey || process.env.R2_SECRET_ACCESS_KEY || "";
    this.bucketName = config.bucketName || process.env.R2_BUCKET_NAME || "footballminiverse-media";
    this.publicUrlPrefix =
      config.publicUrlPrefix ||
      process.env.R2_PUBLIC_URL ||
      `https://media.footballminiverse.com`;
    this.endpoint =
      config.endpoint ||
      (this.accountId
        ? `https://${this.accountId}.r2.cloudflarestorage.com`
        : `https://${this.bucketName}.r2.cloudflarestorage.com`);
  }

  private cleanKey(relativePath: string): string {
    return relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  }

  public getUrl(relativePath: string): string {
    const key = this.cleanKey(relativePath);
    const prefix = this.publicUrlPrefix.replace(/\/+$/, "");
    return `${prefix}/${key}`;
  }

  private hmacSha256(key: Buffer | string, data: string): Buffer {
    return createHmac("sha256", key).update(data, "utf8").digest();
  }

  private getSignatureKey(key: string, dateStamp: string, regionName: string, serviceName: string): Buffer {
    const kDate = this.hmacSha256(`AWS4${key}`, dateStamp);
    const kRegion = this.hmacSha256(kDate, regionName);
    const kService = this.hmacSha256(kRegion, serviceName);
    return this.hmacSha256(kService, "aws4_request");
  }

  private buildSignedHeaders(
    method: string,
    key: string,
    payloadBuffer: Buffer,
    contentType?: string
  ): Record<string, string> {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.substring(0, 8);
    const region = "auto";
    const service = "s3";
    const host = new URL(this.endpoint).host;

    const payloadHash = createHash("sha256").update(payloadBuffer).digest("hex");

    const headers: Record<string, string> = {
      host,
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
    };

    if (contentType) {
      headers["content-type"] = contentType;
    }

    const sortedHeaderKeys = Object.keys(headers).sort();
    const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${headers[k]}\n`).join("");
    const signedHeaders = sortedHeaderKeys.join(";");

    const canonicalUri = `/${encodeURIComponent(this.bucketName)}/${key.split("/").map(encodeURIComponent).join("/")}`;
    const canonicalRequest = [
      method,
      canonicalUri,
      "", // query params
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join("\n");

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      credentialScope,
      createHash("sha256").update(canonicalRequest, "utf8").digest("hex"),
    ].join("\n");

    const signingKey = this.getSignatureKey(this.secretAccessKey, dateStamp, region, service);
    const signature = createHmac("sha256", signingKey).update(stringToSign, "utf8").digest("hex");

    const authorization = `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    return {
      ...headers,
      Authorization: authorization,
    };
  }

  async save(relativePath: string, data: Buffer | string, contentType?: string): Promise<StorageSaveResult> {
    const cleanKey = this.cleanKey(relativePath);
    const buffer = typeof data === "string" ? Buffer.from(data, "utf8") : data;
    const inferredContentType =
      contentType ||
      (cleanKey.endsWith(".webp")
        ? "image/webp"
        : cleanKey.endsWith(".json")
        ? "application/json"
        : cleanKey.endsWith(".png")
        ? "image/png"
        : "application/octet-stream");

    // If R2 credentials are not configured (e.g. local dev / test mock), simulate or fail gracefully
    if (!this.accessKeyId || !this.secretAccessKey) {
      return {
        relativePath: cleanKey,
        publicUrl: this.getUrl(cleanKey),
        fileSizeBytes: buffer.length,
      };
    }

    const headers = this.buildSignedHeaders("PUT", cleanKey, buffer, inferredContentType);
    const targetUrl = `${this.endpoint}/${encodeURIComponent(this.bucketName)}/${cleanKey
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    const res = await fetch(targetUrl, {
      method: "PUT",
      headers,
      body: new Uint8Array(buffer),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "Unknown error");
      throw new Error(`R2 Upload failed for "${cleanKey}" (${res.status}): ${errorText}`);
    }

    return {
      relativePath: cleanKey,
      publicUrl: this.getUrl(cleanKey),
      fileSizeBytes: buffer.length,
    };
  }

  async get(relativePath: string): Promise<Buffer | null> {
    const cleanKey = this.cleanKey(relativePath);
    if (!this.accessKeyId || !this.secretAccessKey) {
      return null;
    }

    const headers = this.buildSignedHeaders("GET", cleanKey, Buffer.alloc(0));
    const targetUrl = `${this.endpoint}/${encodeURIComponent(this.bucketName)}/${cleanKey
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    try {
      const res = await fetch(targetUrl, { method: "GET", headers, signal: AbortSignal.timeout(10000) });
      if (!res.ok) return null;
      const arrayBuf = await res.arrayBuffer();
      return Buffer.from(arrayBuf);
    } catch {
      return null;
    }
  }

  async exists(relativePath: string): Promise<boolean> {
    const cleanKey = this.cleanKey(relativePath);
    if (!this.accessKeyId || !this.secretAccessKey) {
      return false;
    }

    const headers = this.buildSignedHeaders("HEAD", cleanKey, Buffer.alloc(0));
    const targetUrl = `${this.endpoint}/${encodeURIComponent(this.bucketName)}/${cleanKey
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    try {
      const res = await fetch(targetUrl, { method: "HEAD", headers, signal: AbortSignal.timeout(10000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  async delete(relativePath: string): Promise<boolean> {
    const cleanKey = this.cleanKey(relativePath);
    if (!this.accessKeyId || !this.secretAccessKey) {
      return true;
    }

    const headers = this.buildSignedHeaders("DELETE", cleanKey, Buffer.alloc(0));
    const targetUrl = `${this.endpoint}/${encodeURIComponent(this.bucketName)}/${cleanKey
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    try {
      const res = await fetch(targetUrl, { method: "DELETE", headers, signal: AbortSignal.timeout(10000) });
      return res.ok || res.status === 404;
    } catch {
      return false;
    }
  }
}

/**
 * Factory function to instantiate the active production storage provider based on env
 */
export function createAssetStorageFromEnv(): IAssetStorage {
  const provider = (process.env.STORAGE_PROVIDER || "").toLowerCase();
  const hasR2Creds = Boolean(process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

  if (provider === "r2" || hasR2Creds) {
    return new R2AssetStorage();
  }

  return new LocalFileAssetStorage();
}
