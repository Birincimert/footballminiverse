/**
 * Openverse Search Provider Adapter
 * Queries Openverse REST API restricted strictly to CC0 and PDM licenses
 */

import type { CandidateSearchOptions, IMediaSearchProvider } from "../../domain/contracts";
import type { MediaCandidateItem } from "../../domain/value-objects";

interface OpenverseApiTag {
  name: string;
}

interface OpenverseApiImageResult {
  id: string;
  title: string;
  url: string;
  thumbnail?: string;
  creator?: string | null;
  creator_url?: string | null;
  license: string;
  license_version?: string;
  license_url?: string;
  foreign_landing_url?: string;
  provider?: string;
  source?: string;
  tags?: OpenverseApiTag[];
  width?: number;
  height?: number;
  filesize?: number;
}

interface OpenverseApiResponse {
  result_count: number;
  page_count: number;
  results: OpenverseApiImageResult[];
}

export interface OpenverseProviderConfig {
  baseUrl?: string;
  apiKey?: string;
  requestDelayMs?: number;
  maxRetries?: number;
  timeoutMs?: number;
}

export class OpenverseSearchProvider implements IMediaSearchProvider {
  public readonly providerName = "openverse";
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly requestDelayMs: number;
  private readonly maxRetries: number;
  private readonly timeoutMs: number;
  private lastRequestTime = 0;

  constructor(config: OpenverseProviderConfig = {}) {
    this.baseUrl = config.baseUrl || "https://api.openverse.org/v1/images/";
    this.apiKey = config.apiKey || process.env.OPENVERSE_API_KEY;
    this.requestDelayMs = config.requestDelayMs ?? Number(process.env.MEDIA_REQUEST_DELAY_MS || 500);
    this.maxRetries = config.maxRetries ?? Number(process.env.MEDIA_MAX_RETRIES || 3);
    this.timeoutMs = config.timeoutMs ?? 8000;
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
    const pageSize = options.limit || 10;

    const searchParams = new URLSearchParams({
      q: cleanQuery,
      // MANDATORY: Request strictly CC0 and PDM from upstream API
      license: "cc0,pdm",
      page_size: String(pageSize),
    });

    if (options.tags && options.tags.length > 0) {
      searchParams.set("tags", options.tags.join(","));
    }

    const url = `${this.baseUrl}?${searchParams.toString()}`;

    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await this.throttle();

        const headers: Record<string, string> = {
          "User-Agent": "FootballMiniverse-MediaPipeline/1.0 (https://footballminiverse.internal; contact: dev@footballminiverse.internal)",
          Accept: "application/json",
        };

        if (this.apiKey) {
          headers["Authorization"] = `Bearer ${this.apiKey}`;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        const response = await fetch(url, {
          method: "GET",
          headers,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 429) {
          // Rate limited -> back off exponentially
          const retryAfterSec = Number(response.headers.get("Retry-After") || 2 * attempt);
          await this.sleep(retryAfterSec * 1000);
          continue;
        }

        if (!response.ok) {
          throw new Error(`Openverse API returned status ${response.status}: ${response.statusText}`);
        }

        const data = (await response.json()) as OpenverseApiResponse;
        if (!data || !Array.isArray(data.results)) {
          return [];
        }

        return data.results.map((item) => ({
          id: item.id,
          title: item.title,
          url: item.url,
          creator: item.creator,
          creatorUrl: item.creator_url,
          foreignLandingUrl: item.foreign_landing_url,
          license: item.license,
          licenseVersion: item.license_version,
          licenseUrl: item.license_url,
          provider: item.provider || "openverse",
          source: item.source || "openverse",
          tags: (item.tags || []).map((t) => t.name),
          thumbnailUrl: item.thumbnail,
          width: item.width,
          height: item.height,
          fileSizeBytes: item.filesize,
        }));
      } catch (err: unknown) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < this.maxRetries) {
          await this.sleep(1000 * Math.pow(2, attempt - 1));
        }
      }
    }

    // Return empty array rather than throwing to ensure pipeline resilience
    console.warn(`[OpenverseProvider] Search failed for query "${query}" after ${this.maxRetries} attempts: ${lastError?.message}`);
    return [];
  }
}
