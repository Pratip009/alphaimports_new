// src/app/api/search/route.ts
// REST API for search - used by client-side infinite scroll and JS-powered search
// Server Actions aren't appropriate here because this is a GET request used
// by client components that need to fetch more data on scroll

import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/lib/elasticsearch/search";
import { SearchQuerySchema } from "@/lib/validations";
import { buildSearchFiltersFromParams } from "@/lib/utils";
import { cache, CacheKeys } from "@/lib/redis";

// Rate limiting via simple in-memory map (use Redis for production)
// In production: use upstash/ratelimit or similar
const requestCounts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 60; // 60 req/min per IP

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = requestCounts.get(ip);

  if (!entry || entry.resetAt < now) {
    requestCounts.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }

  if (entry.count >= RATE_LIMIT) return true;

  entry.count++;
  return false;
}

export async function GET(req: NextRequest) {
  // Rate limiting
  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { searchParams } = req.nextUrl;
  const params = Object.fromEntries(searchParams.entries());

  const parsed = SearchQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { q, sort, page, pageSize, ...rest } = parsed.data;
  const filters = buildSearchFiltersFromParams(rest as Record<string, string>);

  // Cache key from the full query string
  const cacheKey = CacheKeys.products(page, searchParams.toString());
  const cached = await cache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "X-Cache": "HIT" },
    });
  }

  try {
    const results = await searchProducts({
      query: q,
      filters,
      sort: sort || "createdAt:desc",
      page,
      pageSize,
    });

    await cache.set(cacheKey, results, 120); // 2 min cache

    return NextResponse.json(results, {
      headers: {
        "X-Cache": "MISS",
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search service unavailable" },
      { status: 503 }
    );
  }
}
