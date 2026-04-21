// src/components/store/AddToCartButton.tsx
"use client";
import { useState } from "react";
import { useCartStore } from "@/hooks/useCart";
import type { CartItem } from "@/types";

interface Props {
  product: CartItem;
  disabled?: boolean;
}

export default function AddToCartButton({ product, disabled }: Props) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <button
      onClick={handleAdd}
      disabled={disabled}
      className={`w-full py-3 rounded-lg font-medium transition-colors ${
        disabled
          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
          : added
          ? "bg-green-600 text-white"
          : "bg-black text-white hover:bg-gray-800"
      }`}
    >
      {disabled ? "Out of Stock" : added ? "Added to Cart ✓" : "Add to Cart"}
    </button>
  );
}
