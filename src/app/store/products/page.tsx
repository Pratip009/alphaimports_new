// src/app/store/products/page.tsx
// SSR: rendered on each request because filters come from searchParams
// All filtering/search goes through Elasticsearch

import { Suspense } from "react";
import { searchProducts } from "@/lib/elasticsearch/search";
import { buildSearchFiltersFromParams } from "@/lib/utils";
import { SearchQuerySchema } from "@/lib/validations";
import ProductGrid from "@/components/store/ProductGrid";
import FilterSidebar from "@/components/store/FilterSidebar";
import SortSelect from "@/components/store/SortSelect";
import SearchBar from "@/components/store/SearchBar";
import type { Metadata } from "next";

// Dynamic because filters come from URL
export const dynamic = "force-dynamic";

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, string>;
}): Metadata {
  const type = searchParams.type;
  return {
    title: type
      ? `${type === "DIAMOND" ? "Diamonds" : "Gemstones"} for Sale`
      : "All Stones",
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Record<string, string>;
}) {
  // Validate and parse search params
  const parsed = SearchQuerySchema.safeParse(searchParams);
  const params = parsed.success ? parsed.data : { page: 1, pageSize: 24 };

  const filters = buildSearchFiltersFromParams(searchParams);

  const results = await searchProducts({
    query: params.q,
    filters,
    sort: params.sort || "createdAt:desc",
    page: params.page,
    pageSize: params.pageSize,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Search bar */}
      <div className="mb-6">
        <SearchBar defaultValue={params.q} />
      </div>

      <div className="flex gap-8">
        {/* Filter Sidebar */}
        <aside className="w-64 flex-shrink-0">
          <Suspense fallback={<div className="h-96 bg-gray-100 animate-pulse rounded" />}>
            <FilterSidebar
              aggregations={results.aggregations}
              currentFilters={searchParams}
            />
          </Suspense>
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-600">
              {results.total.toLocaleString()} results
            </p>
            <SortSelect currentSort={params.sort} />
          </div>

          <Suspense
            fallback={
              <div className="grid grid-cols-3 gap-6">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="h-64 bg-gray-100 animate-pulse rounded" />
                ))}
              </div>
            }
          >
            <ProductGrid
              products={results.products}
              total={results.total}
              page={results.page}
              pageSize={results.pageSize}
              totalPages={results.totalPages}
              currentFilters={searchParams}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
