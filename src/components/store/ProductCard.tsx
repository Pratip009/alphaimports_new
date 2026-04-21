// src/components/store/ProductCard.tsx
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import type { ESProduct } from "@/types/search";

export default function ProductCard({ product }: { product: ESProduct }) {
  const price = product.salePrice ?? product.price;
  const attrs = product.attributes as Record<string, unknown>;

  return (
    <Link href={`/store/products/${product.slug}`} className="group block">
      <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-3">
        {product.primaryImage ? (
          <img
            src={product.primaryImage}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <span className="text-4xl">💎</span>
          </div>
        )}
      </div>

      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
          {product.type}
          {attrs.carat ? ` · ${attrs.carat}ct` : ""}
          {attrs.shape ? ` · ${attrs.shape}` : ""}
        </p>
        <h3 className="font-medium text-sm leading-tight group-hover:underline">
          {product.name}
        </h3>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-semibold">{formatCurrency(price)}</span>
          {product.salePrice && (
            <span className="text-xs text-gray-400 line-through">
              {formatCurrency(product.price)}
            </span>
          )}
        </div>
        {product.stock === 0 && (
          <p className="text-xs text-red-500 mt-1">Out of stock</p>
        )}
      </div>
    </Link>
  );
}
