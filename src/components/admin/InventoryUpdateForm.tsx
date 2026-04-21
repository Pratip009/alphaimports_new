// src/components/admin/InventoryUpdateForm.tsx
"use client";

import { useState, useTransition } from "react";
import { updateInventoryAction } from "@/actions/order.actions";

interface Props {
  inventoryId: string;
  currentStock: number;
}

export default function InventoryUpdateForm({ inventoryId, currentStock }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateInventoryAction(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
      <input type="hidden" name="inventoryId" value={inventoryId} />
      <input
        name="stock"
        type="number"
        min="0"
        defaultValue={currentStock}
        className="w-20 border rounded px-2 py-1 text-sm"
      />
      <button
        type="submit"
        disabled={isPending}
        className="text-xs px-2 py-1 bg-black text-white rounded hover:bg-gray-800 disabled:opacity-50 whitespace-nowrap"
      >
        {isPending ? "…" : saved ? "✓" : "Save"}
      </button>
    </form>
  );
}
