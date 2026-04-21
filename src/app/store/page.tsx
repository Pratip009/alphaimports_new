// src/app/store/page.tsx
// SSG: revalidated every 60 seconds via ISR
// Fetches featured products from Elasticsearch

import { searchProducts } from "@/lib/elasticsearch/search";
import ProductCard from "@/components/store/ProductCard";
import HeroBanner from "@/components/store/HeroBanner";
import { cache, CacheKeys } from "@/lib/redis";

export const revalidate = 60; // ISR: regenerate every 60s

async function getFeaturedProducts() {
  const cacheKey = CacheKeys.featuredProducts();
  const cached = await cache.get(cacheKey);
  if (cached) return cached as Awaited<ReturnType<typeof searchProducts>>;

  const result = await searchProducts({
    filters: { isFeatured: true, inStock: true },
    sort: "createdAt:desc",
    pageSize: 8,
  });

  await cache.set(cacheKey, result, 300); // 5 min cache
  return result;
}

async function getDiamonds() {
  return searchProducts({
    filters: { type: "DIAMOND", inStock: true },
    sort: "createdAt:desc",
    pageSize: 4,
  });
}

async function getGemstones() {
  return searchProducts({
    filters: { type: "GEMSTONE", inStock: true },
    sort: "createdAt:desc",
    pageSize: 4,
  });
}

export default async function HomePage() {
  // Parallel data fetching via Promise.all
  const [featured, diamonds, gemstones] = await Promise.all([
    getFeaturedProducts(),
    getDiamonds(),
    getGemstones(),
  ]);

  return (
    <div>
      <HeroBanner />

      {/* Featured */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-semibold mb-8">Featured Stones</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {featured.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Diamonds */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-semibold">Diamonds</h2>
            <a href="/store/products?type=DIAMOND" className="text-sm underline">
              View All
            </a>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {diamonds.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Gemstones */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-semibold">Gemstones</h2>
          <a href="/store/products?type=GEMSTONE" className="text-sm underline">
            View All
          </a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {gemstones.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
