// src/app/store/products/[slug]/page.tsx
// SSR with caching: product page rendered server-side
// Uses Elasticsearch for read (fast) but falls back to DB

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductFromES } from "@/lib/elasticsearch/search";
import { cache, CacheKeys } from "@/lib/redis";
import ProductImages from "@/components/store/ProductImages";
import ProductDetails from "@/components/store/ProductDetails";
import AddToCartButton from "@/components/store/AddToCartButton";
import ProductAttributes from "@/components/store/ProductAttributes";
import { formatCurrency } from "@/lib/utils";
import type { ESProduct } from "@/types/search";

// Cache product pages for 5 minutes
export const revalidate = 300;

async function getProduct(slug: string): Promise<ESProduct | null> {
  const cacheKey = CacheKeys.product(slug);
  const cached = await cache.get<ESProduct>(cacheKey);
  if (cached) return cached;

  const product = await getProductFromES(slug, true);
  if (product) {
    await cache.set(cacheKey, product, 300);
  }
  return product;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProduct(params.slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: product.primaryImage ? [{ url: product.primaryImage }] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const isInStock = product.stock > 0;
  const displayPrice = product.salePrice ?? product.price;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Images */}
        <ProductImages images={product.images} name={product.name} />

        {/* Details */}
        <div className="space-y-6">
          <div>
            <span className="text-xs uppercase tracking-widest text-gray-500">
              {product.type}
            </span>
            <h1 className="text-3xl font-semibold mt-1">{product.name}</h1>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold">
              {formatCurrency(displayPrice)}
            </span>
            {product.salePrice && (
              <span className="text-xl text-gray-400 line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          {/* Stock */}
          <div>
            {isInStock ? (
              <span className="text-sm text-green-600">In Stock ({product.stock} available)</span>
            ) : (
              <span className="text-sm text-red-600">Out of Stock</span>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-gray-600 leading-relaxed">{product.description}</p>
          )}

          {/* Add to Cart */}
          <AddToCartButton
            product={{
              productId: product.id,
              slug: product.slug,
              name: product.name,
              price: displayPrice,
              primaryImage: product.primaryImage,
              quantity: 1,
            }}
            disabled={!isInStock}
          />

          {/* Attributes Table */}
          <ProductAttributes
            type={product.type}
            attributes={product.attributes}
          />
        </div>
      </div>
    </div>
  );
}
