// src/components/store/SortSelect.tsx
"use client";
import { useRouter, useSearchParams } from "next/navigation";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest" },
  { value: "price:asc", label: "Price: Low to High" },
  { value: "price:desc", label: "Price: High to Low" },
  { value: "carat:desc", label: "Carat: High to Low" },
  { value: "carat:asc", label: "Carat: Low to High" },
  { value: "relevance:desc", label: "Best Match" },
];

export default function SortSelect({ currentSort }: { currentSort?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <select
      value={currentSort || "createdAt:desc"}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("sort", e.target.value);
        params.set("page", "1");
        router.push(`/store/products?${params.toString()}`);
      }}
      className="border rounded px-3 py-1.5 text-sm bg-white"
    >
      {SORT_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
