// src/lib/elasticsearch/search.ts
// This is the primary read path for products.
// All listing/search/filtering goes through Elasticsearch.
// PostgreSQL is only used for writes and admin operations.

import { esClient, PRODUCTS_INDEX } from "./client";
import type { SearchFilters, SearchResult, ESProduct } from "@/types/search";

export interface SearchParams {
  query?: string;
  filters?: SearchFilters;
  sort?: string;
  page?: number;
  pageSize?: number;
  // search_after for deep pagination (better than offset for 100K+ docs)
  searchAfter?: unknown[];
}

export async function searchProducts(
  params: SearchParams
): Promise<SearchResult> {
  const {
    query,
    filters = {},
    sort = "createdAt:desc",
    page = 1,
    pageSize = 24,
    searchAfter,
  } = params;

  const must: unknown[] = [{ term: { isActive: true } }];
  const filterClauses: unknown[] = [];

  // ── Full-text search ────────────────────────────────────────────────────────
  if (query && query.trim()) {
    must.push({
      multi_match: {
        query: query.trim(),
        fields: [
          "name^3", // boost name matches
          "name.autocomplete^2",
          "description",
          "attributes.shape",
          "attributes.color",
          "attributes.variety",
          "attributes.origin",
        ],
        type: "best_fields",
        fuzziness: "AUTO",
      },
    });
  }

  // ── AND Filters ─────────────────────────────────────────────────────────────
  // Product type filter
  if (filters.type) {
    filterClauses.push({ term: { type: filters.type } });
  }

  // Price range
  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    filterClauses.push({
      range: {
        price: {
          ...(filters.priceMin !== undefined && { gte: filters.priceMin }),
          ...(filters.priceMax !== undefined && { lte: filters.priceMax }),
        },
      },
    });
  }

  // Carat range
  if (filters.caratMin !== undefined || filters.caratMax !== undefined) {
    filterClauses.push({
      range: {
        "attributes.carat": {
          ...(filters.caratMin !== undefined && { gte: filters.caratMin }),
          ...(filters.caratMax !== undefined && { lte: filters.caratMax }),
        },
      },
    });
  }

  // MM size range (for gemstones)
  if (filters.mmMin !== undefined || filters.mmMax !== undefined) {
    filterClauses.push({
      range: {
        "attributes.mmLength": {
          ...(filters.mmMin !== undefined && { gte: filters.mmMin }),
          ...(filters.mmMax !== undefined && { lte: filters.mmMax }),
        },
      },
    });
  }

  // Multi-value keyword filters (e.g. cut: ["Excellent", "Very Good"])
  const keywordFilters: Array<{ field: string; values: string[] }> = [
    { field: "attributes.cut", values: filters.cut || [] },
    { field: "attributes.color", values: filters.color || [] },
    { field: "attributes.clarity", values: filters.clarity || [] },
    { field: "attributes.shape", values: filters.shape || [] },
    { field: "attributes.fluorescence", values: filters.fluorescence || [] },
    { field: "attributes.certificate", values: filters.certificate || [] },
    { field: "attributes.origin", values: filters.origin || [] },
    { field: "attributes.treatment", values: filters.treatment || [] },
    { field: "attributes.species", values: filters.species || [] },
    { field: "attributes.variety", values: filters.variety || [] },
  ];

  for (const kf of keywordFilters) {
    if (kf.values.length > 0) {
      filterClauses.push({ terms: { [kf.field]: kf.values } });
    }
  }

  // In-stock filter
  if (filters.inStock) {
    filterClauses.push({ range: { stock: { gt: 0 } } });
  }

  if (filters.isFeatured) {
    filterClauses.push({ term: { isFeatured: true } });
  }

  // ── Sorting ─────────────────────────────────────────────────────────────────
  const [sortField, sortOrder] = sort.split(":");
  const sortConfig = buildSort(sortField, sortOrder as "asc" | "desc");

  // ── Aggregations (facets for sidebar filters) ────────────────────────────────
  const aggregations = buildAggregations(filters);

  // ── Build query ─────────────────────────────────────────────────────────────
  const esQuery = {
    index: PRODUCTS_INDEX,
    body: {
      query: {
        bool: {
          must,
          filter: filterClauses,
        },
      },
      sort: sortConfig,
      size: pageSize,
      // Use search_after for deep pagination (avoids ES offset limit)
      ...(searchAfter
        ? { search_after: searchAfter }
        : { from: (page - 1) * pageSize }),
      aggs: aggregations,
      // Only fetch fields we need for listing
      _source: [
        "id",
        "slug",
        "name",
        "type",
        "price",
        "salePrice",
        "primaryImage",
        "attributes",
        "stock",
        "isFeatured",
        "createdAt",
      ],
      track_total_hits: true, // accurate count for 100K+ docs
    },
  };

  const response = await esClient.search(esQuery);
  const hits = response.hits.hits;
  const total =
    typeof response.hits.total === "object"
      ? response.hits.total.value
      : response.hits.total || 0;

  return {
    products: hits.map((hit) => ({
      ...(hit._source as ESProduct),
      _id: hit._id,
      _score: hit._score,
      _sort: hit.sort, // used for search_after in next page
    })),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    aggregations: parseAggregations(response.aggregations),
    lastSort: hits.length > 0 ? hits[hits.length - 1].sort : undefined,
  };
}

function buildSort(field: string, order: "asc" | "desc" = "desc") {
  const sortMap: Record<string, unknown> = {
    price: { price: { order } },
    carat: { "attributes.carat": { order } },
    name: { "name.keyword": { order } },
    createdAt: { createdAt: { order } },
    featured: { isFeatured: { order: "desc" } },
    // _score is default when there's a text query
    relevance: { _score: { order: "desc" } },
  };

  return [sortMap[field] || { createdAt: { order: "desc" } }, { id: "asc" }]; // secondary sort for stable pagination
}

function buildAggregations(currentFilters: SearchFilters) {
  // We build aggregations to show filter counts
  // Each facet uses a filter aggregation to show counts
  // even when other filters are applied (except its own)
  return {
    type_counts: {
      terms: { field: "type", size: 10 },
    },
    price_range: {
      stats: { field: "price" },
    },
    carat_range: {
      stats: { field: "attributes.carat" },
    },
    cut: {
      terms: { field: "attributes.cut", size: 20 },
    },
    color: {
      terms: { field: "attributes.color", size: 30 },
    },
    clarity: {
      terms: { field: "attributes.clarity", size: 20 },
    },
    shape: {
      terms: { field: "attributes.shape", size: 20 },
    },
    fluorescence: {
      terms: { field: "attributes.fluorescence", size: 10 },
    },
    certificate: {
      terms: { field: "attributes.certificate", size: 10 },
    },
    origin: {
      terms: { field: "attributes.origin", size: 30 },
    },
    treatment: {
      terms: { field: "attributes.treatment", size: 20 },
    },
    species: {
      terms: { field: "attributes.species", size: 20 },
    },
    variety: {
      terms: { field: "attributes.variety", size: 30 },
    },
  };
}

function parseAggregations(rawAggs: unknown): Record<string, unknown> {
  if (!rawAggs) return {};
  const aggs = rawAggs as Record<string, unknown>;
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(aggs)) {
    const v = value as Record<string, unknown>;
    if (v.buckets) {
      result[key] = (v.buckets as Array<{ key: string; doc_count: number }>).map((b) => ({
        value: b.key,
        count: b.doc_count,
      }));
    } else {
      result[key] = value; // stats aggregations
    }
  }
  return result;
}

// ── Index a single product (called after DB write) ───────────────────────────
export async function indexProduct(product: ESProduct): Promise<void> {
  await esClient.index({
    index: PRODUCTS_INDEX,
    id: product.id,
    document: product,
  });
}

// ── Delete a product from index ───────────────────────────────────────────────
export async function deleteProductFromIndex(productId: string): Promise<void> {
  await esClient.delete({
    index: PRODUCTS_INDEX,
    id: productId,
  });
}

// ── Bulk index products (for initial seeding / full reindex) ─────────────────
export async function bulkIndexProducts(products: ESProduct[]): Promise<void> {
  if (products.length === 0) return;

  const operations = products.flatMap((product) => [
    { index: { _index: PRODUCTS_INDEX, _id: product.id } },
    product,
  ]);

  const response = await esClient.bulk({ operations, refresh: true });

  if (response.errors) {
    const errors = response.items.filter((item) => item.index?.error);
    console.error("Bulk index errors:", JSON.stringify(errors, null, 2));
    throw new Error(`Bulk index failed for ${errors.length} documents`);
  }
}

// ── Get single product from ES (for display) ─────────────────────────────────
export async function getProductFromES(
  idOrSlug: string,
  bySlug = false
): Promise<ESProduct | null> {
  if (bySlug) {
    const result = await esClient.search({
      index: PRODUCTS_INDEX,
      body: {
        query: { term: { slug: idOrSlug } },
        size: 1,
      },
    });
    const hit = result.hits.hits[0];
    return hit ? (hit._source as ESProduct) : null;
  }

  try {
    const result = await esClient.get({
      index: PRODUCTS_INDEX,
      id: idOrSlug,
    });
    return result._source as ESProduct;
  } catch {
    return null;
  }
}
