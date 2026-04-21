// src/components/admin/UpdateOrderStatusForm.tsx
"use client";

import { useState, useTransition } from "react";
import { updateOrderStatusAction } from "@/actions/order.actions";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

interface Props {
  orderId: string;
  currentStatus: string;
  currentTracking?: string | null;
  currentCarrier?: string | null;
}

export default function UpdateOrderStatusForm({
  orderId,
  currentStatus,
  currentTracking,
  currentCarrier,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(currentStatus);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateOrderStatusAction(formData);
      if (result.success) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError(result.error ?? "Failed to update");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border rounded-lg p-4 space-y-3">
      <h3 className="font-medium text-sm">Update Status</h3>

      <input type="hidden" name="orderId" value={orderId} />

      <div>
        <label className="block text-xs text-gray-500 mb-1">Status</label>
        <select
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full border rounded px-2 py-1.5 text-sm"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {status === "SHIPPED" && (
        <>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Carrier</label>
            <input
              name="carrier"
              defaultValue={currentCarrier ?? ""}
              placeholder="FedEx, UPS, USPS…"
              className="w-full border rounded px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Tracking Number
            </label>
            <input
              name="trackingNumber"
              defaultValue={currentTracking ?? ""}
              className="w-full border rounded px-2 py-1.5 text-sm"
            />
          </div>
        </>
      )}

      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-black text-white py-1.5 rounded text-sm hover:bg-gray-800 disabled:opacity-50"
      >
        {isPending ? "Updating…" : success ? "Updated ✓" : "Update Order"}
      </button>
    </form>
  );
}
