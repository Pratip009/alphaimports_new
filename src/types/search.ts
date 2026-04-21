// src/types/search.ts

export interface SearchFilters {
  type?: "DIAMOND" | "GEMSTONE";
  priceMin?: number;
  priceMax?: number;
  caratMin?: number;
  caratMax?: number;
  mmMin?: number;
  mmMax?: number;
  cut?: string[];
  color?: string[];
  clarity?: string[];
  shape?: string[];
  fluorescence?: string[];
  certificate?: string[];
  origin?: string[];
  treatment?: string[];
  species?: string[];
  variety?: string[];
  inStock?: boolean;
  isFeatured?: boolean;
}

export interface ESProduct {
  id: string;
  slug: string;
  name: string;
  description?: string;
  type: "DIAMOND" | "GEMSTONE";
  price: number;
  salePrice?: number;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
  stock: number;
  primaryImage?: string;
  images: Array<{ url: string; altText?: string; position: number }>;
  attributes: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  // ES internal fields added after fetch:
  _id?: string;
  _score?: number | null;
  _sort?: unknown[];
}

export interface SearchResult {
  products: ESProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  aggregations: Record<string, AggregationResult | StatsResult>;
  lastSort?: unknown[]; // for search_after pagination
}

export interface AggregationBucket {
  value: string;
  count: number;
}

export type AggregationResult = AggregationBucket[];

export interface StatsResult {
  count: number;
  min: number;
  max: number;
  avg: number;
  sum: number;
}
