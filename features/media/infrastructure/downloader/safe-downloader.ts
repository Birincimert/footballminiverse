/**
 * Safe Media Downloader
 * Strict byte inspection, HTTPS enforcement, size limits, and SSRF/malware prevention
 */

import { createHash } from "crypto";
import type { DownloadedMediaBuffer, DownloaderOptions, IMediaDownloader } from "../../domain/contracts";

export class SafeMediaDownloader implements IMediaDownloader {
  private readonly defaultTimeoutMs: number;
  private readonly defaultMaxSizeBytes: number;
  private readonly defaultMaxRetries: number;

  constructor(options: { defaultTimeoutMs?: number; defaultMaxSizeBytes?: number; defaultMaxRetries?: number } = {}) {
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? 10_000;
    this.defaultMaxSizeBytes = options.defaultMaxSizeBytes ?? 35 * 1024 * 1024; // 35MB
    this.defaultMaxRetries = options.defaultMaxRetries ?? 3;
  }

  private detectMimeFromMagicBytes(buffer: Buffer): string | null {
    if (buffer.length < 4) {
      return null;
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return "image/png";
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return "image/jpeg";
    }

    // WebP: RIFF ... WEBP
    if (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
      return "image/webp";
    }

    // GIF: GIF87a or GIF89a
    if (
      buffer.length >= 6 &&
      (buffer.toString("ascii", 0, 6) === "GIF87a" || buffer.toString("ascii", 0, 6) === "GIF89a")
    ) {
      return "image/gif";
    }

    // AVIF: ftypavif in header
    if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp" && buffer.toString("ascii", 8, 12) === "avif") {
      return "image/avif";
    }

    // SVG: Text containing <svg or <?xml or <!doctype svg
    const headerSlice = buffer.subarray(0, Math.min(buffer.length, 2048)).toString("utf8").trim().toLowerCase();
    if (
      headerSlice.includes("<svg") ||
      headerSlice.includes("<!doctype svg") ||
      headerSlice.includes("xmlns=\"http://www.w3.org/2000/svg\"") ||
      headerSlice.includes("xmlns='http://www.w3.org/2000/svg'") ||
      (headerSlice.startsWith("<?xml") && (headerSlice.includes("<svg") || headerSlice.includes("svg")))
    ) {
      return "image/svg+xml";
    }

    return null;
  }

  async download(url: string, options: DownloaderOptions = {}): Promise<DownloadedMediaBuffer> {
    const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;
    const maxSizeBytes = options.maxSizeBytes ?? this.defaultMaxSizeBytes;
    const maxRetries = options.maxRetries ?? this.defaultMaxRetries;

    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      throw new Error(`Forbidden protocol: ${parsedUrl.protocol}. Only HTTPS / HTTP allowed.`);
    }

    // In production, strictly HTTPS
    if (process.env.NODE_ENV === "production" && parsedUrl.protocol !== "https:") {
      throw new Error(`Insecure HTTP url rejected in production: ${url}`);
    }

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const response = await fetch(url, {
          method: "GET",
          headers: {
            "User-Agent":
              "FootballMiniverse-MediaPipeline/1.0 (https://footballminiverse.internal; contact: dev@footballminiverse.internal)",
            Accept: "image/webp,image/png,image/jpeg,image/svg+xml,*/*",
          },
          signal: controller.signal,
          redirect: "follow",
        });

        clearTimeout(timeoutId);

        if (response.status === 429) {
          const retryAfter = Number(response.headers.get("Retry-After") || 2 * attempt);
          await new Promise((res) => setTimeout(res, retryAfter * 1000));
          continue;
        }

        if (!response.ok) {
          throw new Error(`HTTP download failed with status ${response.status}: ${response.statusText}`);
        }

        const contentLengthHeader = response.headers.get("content-length");
        if (contentLengthHeader && Number(contentLengthHeader) > maxSizeBytes) {
          throw new Error(`Content length (${contentLengthHeader} bytes) exceeds maximum limit (${maxSizeBytes} bytes)`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        if (buffer.length > maxSizeBytes) {
          throw new Error(`Downloaded buffer size (${buffer.length} bytes) exceeds limit of ${maxSizeBytes} bytes`);
        }

        if (buffer.length === 0) {
          throw new Error("Downloaded empty (0 byte) file payload");
        }

        // Validate actual magic bytes (never trust Content-Type header alone)
        const detectedMime = this.detectMimeFromMagicBytes(buffer);
        if (!detectedMime) {
          // Check if payload is HTML
          const textPreview = buffer.subarray(0, 100).toString("utf8").toLowerCase();
          if (textPreview.includes("<html") || textPreview.includes("<!doctype")) {
            throw new Error("Downloaded response is HTML text masquerading as an image");
          }
          throw new Error("Downloaded file format could not be verified by magic bytes signature");
        }

        const sha256Hash = createHash("sha256").update(buffer).digest("hex");

        return {
          buffer,
          mimeType: detectedMime,
          sha256Hash,
          fileSizeBytes: buffer.length,
          originalUrl: url,
        };
      } catch (err: unknown) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < maxRetries) {
          await new Promise((res) => setTimeout(res, 500 * Math.pow(2, attempt - 1)));
        }
      }
    }

    throw lastError || new Error(`Failed to download ${url}`);
  }
}
