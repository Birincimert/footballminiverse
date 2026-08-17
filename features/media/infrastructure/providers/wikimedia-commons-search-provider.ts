/**
 * Wikimedia Commons Search Provider
 * Uses official Wikimedia Action API to query Commons File namespace (ns=6)
 * and retrieves structured extmetadata for CC0 / Public Domain verification
 */

import type { CandidateSearchOptions, IMediaSearchProvider } from "../../domain/contracts";
import type { MediaCandidateItem } from "../../domain/value-objects";

interface WikimediaExtMetadataField {
  value?: string | number;
  source?: string;
  hidden?: string;
}

interface WikimediaExtMetadata {
  LicenseShortName?: WikimediaExtMetadataField;
  LicenseUrl?: WikimediaExtMetadataField;
  License?: WikimediaExtMetadataField;
  UsageTerms?: WikimediaExtMetadataField;
  Artist?: WikimediaExtMetadataField;
  Credit?: WikimediaExtMetadataField;
  Categories?: WikimediaExtMetadataField;
  ImageDescription?: WikimediaExtMetadataField;
  ObjectName?: WikimediaExtMetadataField;
  Copyrighted?: WikimediaExtMetadataField;
  DateTimeOriginal?: WikimediaExtMetadataField;
  [key: string]: WikimediaExtMetadataField | undefined;
}

interface WikimediaImageInfo {
  url?: string;
  descriptionurl?: string;
  size?: number;
  width?: number;
  height?: number;
  mime?: string;
  extmetadata?: WikimediaExtMetadata;
}

interface WikimediaPage {
  pageid: number;
  ns: number;
  title: string;
  imageinfo?: WikimediaImageInfo[];
}

interface WikimediaQueryResponse {
  query?: {
    pages?: Record<string, WikimediaPage>;
  };
  error?: {
    code: string;
    info: string;
  };
}

export interface WikimediaProviderConfig {
  baseUrl?: string;
  requestDelayMs?: number;
  maxRetries?: number;
  timeoutMs?: number;
  userAgent?: string;
}

function stripHtmlTags(htmlStr?: string | null): string {
  if (!htmlStr) return "";
  return htmlStr.replace(/<[^>]*>?/gm, "").trim();
}

export class WikimediaCommonsSearchProvider implements IMediaSearchProvider {
  public readonly providerName = "wikimedia";
  private readonly baseUrl: string;
  private readonly requestDelayMs: number;
  private readonly maxRetries: number;
  private readonly timeoutMs: number;
  private readonly userAgent: string;
  private lastRequestTime = 0;

  constructor(config: WikimediaProviderConfig = {}) {
    this.baseUrl = config.baseUrl || "https://commons.wikimedia.org/w/api.php";
    this.requestDelayMs = config.requestDelayMs ?? Number(process.env.MEDIA_REQUEST_DELAY_MS || 500);
    this.maxRetries = config.maxRetries ?? Number(process.env.MEDIA_MAX_RETRIES || 3);
    this.timeoutMs = config.timeoutMs ?? 10_000;
    this.userAgent =
      config.userAgent ||
      "FootballMiniverse-MediaPipeline/1.0 (https://footballminiverse.internal; contact: dev@footballminiverse.internal)";
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async throttle(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastRequestTime;
    if (elapsed < this.requestDelayMs) {
      await this.sleep(this.requestDelayMs - elapsed);
    }
    this.lastRequestTime = Date.now();
  }

  async searchCandidates(query: string, options: CandidateSearchOptions = {}): Promise<MediaCandidateItem[]> {
    if (!query || query.trim().length === 0) {
      return [];
    }

    const cleanQuery = query.trim();
    const limit = options.limit || 10;

    // Search specifically in File namespace (ns 6)
    const searchParams = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: cleanQuery,
      gsrnamespace: "6",
      gsrlimit: String(limit),
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata",
      format: "json",
      origin: "*",
    });

    const url = `${this.baseUrl}?${searchParams.toString()}`;

    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await this.throttle();

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        const response = await fetch(url, {
          method: "GET",
          headers: {
            "User-Agent": this.userAgent,
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 429) {
          const retryAfterSec = Number(response.headers.get("Retry-After") || 2 * attempt);
          await this.sleep(retryAfterSec * 1000);
          continue;
        }

        if (!response.ok) {
          throw new Error(`Wikimedia API returned status ${response.status}: ${response.statusText}`);
        }

        const data = (await response.json()) as WikimediaQueryResponse;
        if (data.error) {
          throw new Error(`Wikimedia API error: ${data.error.code} - ${data.error.info}`);
        }

        if (!data.query || !data.query.pages) {
          return [];
        }

        const candidates: MediaCandidateItem[] = [];
        const pages = Object.values(data.query.pages);

        for (const page of pages) {
          const imageinfo = page.imageinfo?.[0];
          if (!imageinfo || !imageinfo.url) {
            continue;
          }

          // Filter out unsupported non-image mime types
          const mime = imageinfo.mime || "";
          if (
            !mime.startsWith("image/") &&
            !mime.includes("svg") &&
            !mime.includes("png") &&
            !mime.includes("jpeg") &&
            !mime.includes("webp")
          ) {
            continue;
          }

          const meta = imageinfo.extmetadata || {};
          const licenseCode = String(
            meta.LicenseShortName?.value || meta.License?.value || meta.UsageTerms?.value || ""
          );
          const licenseUrl = meta.LicenseUrl?.value ? String(meta.LicenseUrl.value) : undefined;
          const artist = stripHtmlTags(meta.Artist?.value ? String(meta.Artist.value) : meta.Credit?.value ? String(meta.Credit.value) : null);
          const rawCategories = meta.Categories?.value ? String(meta.Categories.value).split("|") : [];
          const description = stripHtmlTags(meta.ImageDescription?.value ? String(meta.ImageDescription.value) : "");
          const objectName = meta.ObjectName?.value ? String(meta.ObjectName.value) : "";

          const candidateTitle = objectName || page.title.replace(/^File:/, "").replace(/\.[^/.]+$/, "");
          const combinedTags = [...rawCategories, description].filter(Boolean);

          candidates.push({
            id: `wikimedia-${page.pageid}`,
            title: candidateTitle,
            url: imageinfo.url,
            creator: artist || null,
            creatorUrl: null,
            foreignLandingUrl: imageinfo.descriptionurl || null,
            license: licenseCode,
            licenseUrl,
            provider: "wikimedia",
            source: "wikimedia",
            tags: combinedTags,
            thumbnailUrl: imageinfo.url,
            width: imageinfo.width,
            height: imageinfo.height,
            fileSizeBytes: imageinfo.size,
          });
        }

        return candidates;
      } catch (err: unknown) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < this.maxRetries) {
          await this.sleep(1000 * Math.pow(2, attempt - 1));
        }
      }
    }

    console.warn(`[WikimediaProvider] Search failed for query "${query}" after ${this.maxRetries} attempts: ${lastError?.message}`);
    return [];
  }
}
