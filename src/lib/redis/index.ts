// src/lib/redis/index.ts
// Optional caching layer - gracefully degrades if Redis is unavailable
// Used for: product pages, search results, user sessions

import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

try {
  if (
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
} catch (error) {
  console.warn("Redis not configured, caching disabled:", error);
}

const DEFAULT_TTL = 60 * 5; // 5 minutes

export const cache = {
  async get<T>(key: string): Promise<T | null> {
    if (!redis) return null;
    try {
      const value = await redis.get<T>(key);
      return value;
    } catch {
      return null;
    }
  },

  async set<T>(
    key: string,
    value: T,
    ttlSeconds = DEFAULT_TTL
  ): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(key, value, { ex: ttlSeconds });
    } catch {
      // fail silently - cache is optional
    }
  },

  async del(key: string): Promise<void> {
    if (!redis) return;
    try {
      await redis.del(key);
    } catch {}
  },

  async delPattern(pattern: string): Promise<void> {
    if (!redis) return;
    try {
      // Upstash Redis supports SCAN
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch {}
  },
};

// Cache key builders
export const CacheKeys = {
  product: (slug: string) => `product:${slug}`,
  products: (page: number, filters: string) =>
    `products:${page}:${filters}`,
  featuredProducts: () => `products:featured`,
  adminProducts: (page: number) => `admin:products:${page}`,
};
