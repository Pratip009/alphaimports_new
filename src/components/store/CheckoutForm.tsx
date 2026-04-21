// src/components/store/CheckoutForm.tsx
"use client";

import { useState } from "react";
import { useCartStore } from "@/hooks/useCart";
import { placeOrderAction } from "@/actions/order.actions";
import { formatCurrency } from "@/lib/utils";
import { useRouter } from "next/navigation";
import type { AuthUser } from "@/types";

interface Address {
  id: string;
  label: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface Props {
  user: AuthUser;
  addresses: Address[];
}

export default function CheckoutForm({ user, addresses }: Props) {
  const { items, total, clearCart } = useCartStore();
  const [selectedAddress, setSelectedAddress] = useState(addresses[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const tax = total * 0.08;
  const shipping = total > 1000 ? 0 : 25;
  const grandTotal = total + tax + shipping;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAddress) {
      setError("Please select a shipping address");
      return;
    }
    if (items.length === 0) {
      setError("Your cart is empty");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await placeOrderAction(items, selectedAddress);
      if (result.success) {
        clearCart();
        router.push(`/store/orders/${result.orderId}?placed=true`);
      } else {
        setError(result.error || "Failed to place order");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Address */}
        <div className="space-y-6">
          <div>
            <h2 className="font-semibold mb-3">Shipping Address</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-gray-500">
                No saved addresses.{" "}
                <a href="/store/account/addresses/new" className="underline">
                  Add one
                </a>
              </p>
            ) : (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex gap-3 border rounded-lg p-3 cursor-pointer ${
                      selectedAddress === addr.id
                        ? "border-black bg-gray-50"
                        : "hover:border-gray-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      value={addr.id}
                      checked={selectedAddress === addr.id}
                      onChange={() => setSelectedAddress(addr.id)}
                      className="mt-0.5"
                    />
                    <div className="text-sm">
                      <p className="font-medium">{addr.label}</p>
                      <p className="text-gray-500">
                        {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-semibold mb-3">Payment</h2>
            <div className="border rounded-lg p-4 bg-gray-50 text-sm text-gray-500">
              Stripe payment integration — connect your Stripe publishable key
              and mount the Stripe Elements component here.
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="bg-gray-50 rounded-lg p-6 h-fit">
          <h2 className="font-semibold mb-4">Order Summary</h2>
          <div className="space-y-3 text-sm mb-4">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(total)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : formatCurrency(shipping)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t">
              <span>Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
          </div>

          {error && (
            <p className="text-red-500 text-sm mt-3 p-2 bg-red-50 rounded">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || items.length === 0}
            className="w-full mt-4 bg-black text-white py-3 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Placing Order..." : `Place Order · ${formatCurrency(grandTotal)}`}
          </button>
        </div>
      </div>
    </form>
  );
}
