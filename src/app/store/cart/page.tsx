// src/app/store/cart/page.tsx
// Client component for cart - state managed by Zustand
"use client";

import { useCartStore } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function CartPage() {
  const { items, removeItem, updateQuantity, total } = useCartStore();

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold mb-4">Your cart is empty</h1>
        <Link
          href="/store/products"
          className="inline-block bg-black text-white px-6 py-3 rounded"
        >
          Browse Stones
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex gap-4 border-b pb-4"
            >
              {item.primaryImage && (
                <img
                  src={item.primaryImage}
                  alt={item.name}
                  className="w-20 h-20 object-cover rounded"
                />
              )}
              <div className="flex-1">
                <Link
                  href={`/store/products/${item.slug}`}
                  className="font-medium hover:underline"
                >
                  {item.name}
                </Link>
                <p className="text-sm text-gray-500 mt-1">
                  {formatCurrency(item.price)} each
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <button
                    onClick={() =>
                      item.quantity > 1
                        ? updateQuantity(item.productId, item.quantity - 1)
                        : removeItem(item.productId)
                    }
                    className="w-6 h-6 border rounded text-sm"
                  >
                    −
                  </button>
                  <span className="text-sm w-6 text-center">{item.quantity}</span>
                  <button
                    onClick={() =>
                      updateQuantity(item.productId, item.quantity + 1)
                    }
                    className="w-6 h-6 border rounded text-sm"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium">
                  {formatCurrency(item.price * item.quantity)}
                </p>
                <button
                  onClick={() => removeItem(item.productId)}
                  className="text-xs text-gray-400 hover:text-red-500 mt-2"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="bg-gray-50 rounded-lg p-6 h-fit">
          <h2 className="font-semibold mb-4">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(total)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{total > 1000 ? "Free" : formatCurrency(25)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax (8%)</span>
              <span>{formatCurrency(total * 0.08)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span>
                {formatCurrency(total + (total > 1000 ? 0 : 25) + total * 0.08)}
              </span>
            </div>
          </div>
          <Link
            href="/store/checkout"
            className="block w-full bg-black text-white text-center py-3 rounded mt-6 hover:bg-gray-800"
          >
            Proceed to Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
