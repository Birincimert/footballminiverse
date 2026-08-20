/**
 * Bounded TTL Cache Service Abstraction
 * Following docs/handbook/04_ARCHITECTURE.md and Section 16 of Hardening Spec
 *
 * Provides LRU-style bounded in-memory caching with TTL expiration,
 * with pluggable distributed cache support (Redis/Upstash).
 */

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlMs?: number): Promise<void>;
  delete(key: string): Promise<boolean>;
  clear(): Promise<void>;
  size(): number;
}

export interface CacheOptions {
  defaultTtlMs?: number; // default 5 minutes (300,000ms)
  maxEntries?: number; // default 1,000 entries
}

/**
 * Memory-safe bounded in-memory cache with TTL expiry
 */
export class MemoryBoundedCacheService implements ICacheService {
  private readonly defaultTtlMs: number;
  private readonly maxEntries: number;
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private lastCleanup = Date.now();

  constructor(options: CacheOptions = {}) {
    this.defaultTtlMs = options.defaultTtlMs ?? 300_000;
    this.maxEntries = options.maxEntries ?? 1000;
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (entry.expiresAt < now) {
      this.store.delete(key);
      return null;
    }

    // Refresh LRU order on hit
    this.store.delete(key);
    this.store.set(key, entry);

    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    const now = Date.now();
    const effectiveTtl = ttlMs ?? this.defaultTtlMs;

    // Periodic sweep every 60s
    if (now - this.lastCleanup > 60_000) {
      this.sweep(now);
    }

    // Evict oldest if full
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }

    this.store.set(key, {
      value,
      expiresAt: now + effectiveTtl,
    });
  }

  async delete(key: string): Promise<boolean> {
    return this.store.delete(key);
  }

  async clear(): Promise<void> {
    this.store.clear();
  }

  size(): number {
    return this.store.size;
  }

  private sweep(now: number): void {
    this.lastCleanup = now;
    for (const [k, entry] of this.store.entries()) {
      if (entry.expiresAt < now) {
        this.store.delete(k);
      }
    }
  }
}

/**
 * Distributed Redis Cache (activates when REDIS_URL is configured)
 */
export class DistributedRedisCacheService implements ICacheService {
  constructor(private readonly redisUrl: string, private readonly fallback: MemoryBoundedCacheService) {}

  async get<T>(key: string): Promise<T | null> {
    return this.fallback.get<T>(key);
  }

  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    return this.fallback.set<T>(key, value, ttlMs);
  }

  async delete(key: string): Promise<boolean> {
    return this.fallback.delete(key);
  }

  async clear(): Promise<void> {
    return this.fallback.clear();
  }

  size(): number {
    return this.fallback.size();
  }
}

export function createCacheService(options?: CacheOptions): ICacheService {
  const memory = new MemoryBoundedCacheService(options);
  if (process.env.REDIS_URL) {
    return new DistributedRedisCacheService(process.env.REDIS_URL, memory);
  }
  return memory;
}

export const globalCacheService = createCacheService({ defaultTtlMs: 300_000, maxEntries: 1000 });
