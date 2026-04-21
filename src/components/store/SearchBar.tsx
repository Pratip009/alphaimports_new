// src/components/store/SearchBar.tsx
"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";

export default function SearchBar({ defaultValue }: { defaultValue?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputRef.current?.value.trim();
    const params = new URLSearchParams(searchParams.toString());
    if (q) params.set("q", q);
    else params.delete("q");
    params.set("page", "1");
    router.push(`/store/products?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        ref={inputRef}
        type="search"
        defaultValue={defaultValue}
        placeholder="Search diamonds, sapphires, emeralds..."
        className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
      />
      <button
        type="submit"
        className="bg-black text-white px-5 py-2 rounded-lg text-sm hover:bg-gray-800"
      >
        Search
      </button>
    </form>
  );
}
