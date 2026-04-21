// src/components/store/ProductGrid.tsx
import ProductCard from "./ProductCard";
import type { ESProduct } from "@/types/search";
import Link from "next/link";

interface Props {
  products: ESProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  currentFilters: Record<string, string>;
}

export default function ProductGrid({
  products,
  total,
  page,
  pageSize,
  totalPages,
  currentFilters,
}: Props) {
  if (products.length === 0) {
    return (
      <div className="text-center py-24 text-gray-500">
        <p className="text-lg">No products found</p>
        <p className="text-sm mt-2">Try adjusting your filters</p>
      </div>
    );
  }

  const buildPageUrl = (p: number) => {
    const params = new URLSearchParams({ ...currentFilters, page: String(p) });
    return `/store/products?${params.toString()}`;
  };

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex justify-center gap-2 text-sm">
          {page > 1 && (
            <Link
              href={buildPageUrl(page - 1)}
              className="px-4 py-2 border rounded hover:bg-gray-50"
            >
              ← Previous
            </Link>
          )}

          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pageNum = Math.max(1, page - 2) + i;
            if (pageNum > totalPages) return null;
            return (
              <Link
                key={pageNum}
                href={buildPageUrl(pageNum)}
                className={`px-4 py-2 border rounded ${
                  pageNum === page
                    ? "bg-black text-white border-black"
                    : "hover:bg-gray-50"
                }`}
              >
                {pageNum}
              </Link>
            );
          })}

          {page < totalPages && (
            <Link
              href={buildPageUrl(page + 1)}
              className="px-4 py-2 border rounded hover:bg-gray-50"
            >
              Next →
            </Link>
          )}
        </div>
      )}

      <p className="text-center text-xs text-gray-400 mt-4">
        Showing {(page - 1) * pageSize + 1}–
        {Math.min(page * pageSize, total)} of {total.toLocaleString()} results
      </p>
    </div>
  );
}
