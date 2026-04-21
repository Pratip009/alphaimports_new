// src/components/store/FilterSidebar.tsx
// Server component that renders filter checkboxes.
// Filters are applied via URL params (no JS required - works without hydration).

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import type { AggregationBucket } from "@/types/search";

interface Props {
  aggregations: Record<string, unknown>;
  currentFilters: Record<string, string>;
}

export default function FilterSidebar({ aggregations, currentFilters }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilter = useCallback(
    (key: string, value: string, checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString());
      const existing = params.get(key)?.split(",").filter(Boolean) ?? [];

      let updated: string[];
      if (checked) {
        updated = [...new Set([...existing, value])];
      } else {
        updated = existing.filter((v) => v !== value);
      }

      if (updated.length === 0) {
        params.delete(key);
      } else {
        params.set(key, updated.join(","));
      }
      params.set("page", "1"); // reset page on filter change
      router.push(`/store/products?${params.toString()}`);
    },
    [router, searchParams]
  );

  const updateRange = useCallback(
    (minKey: string, maxKey: string, min?: string, max?: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (min) params.set(minKey, min); else params.delete(minKey);
      if (max) params.set(maxKey, max); else params.delete(maxKey);
      params.set("page", "1");
      router.push(`/store/products?${params.toString()}`);
    },
    [router, searchParams]
  );

  const clearAll = () => {
    router.push("/store/products");
  };

  const hasFilters = Object.keys(currentFilters).some(
    (k) => k !== "page" && k !== "pageSize" && k !== "sort"
  );

  const getSelected = (key: string): string[] =>
    currentFilters[key]?.split(",").filter(Boolean) ?? [];

  return (
    <div className="space-y-6">
      {hasFilters && (
        <button
          onClick={clearAll}
          className="text-sm text-red-500 hover:underline"
        >
          Clear all filters
        </button>
      )}

      {/* Type */}
      <FilterSection title="Type">
        {[
          { value: "DIAMOND", label: "Diamonds" },
          { value: "GEMSTONE", label: "Gemstones" },
        ].map((opt) => (
          <CheckboxItem
            key={opt.value}
            label={opt.label}
            checked={currentFilters.type === opt.value}
            onChange={(checked) => {
              const params = new URLSearchParams(searchParams.toString());
              if (checked) params.set("type", opt.value);
              else params.delete("type");
              params.set("page", "1");
              router.push(`/store/products?${params.toString()}`);
            }}
          />
        ))}
      </FilterSection>

      {/* Price Range */}
      <FilterSection title="Price">
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            defaultValue={currentFilters.priceMin}
            onBlur={(e) =>
              updateRange(
                "priceMin",
                "priceMax",
                e.target.value || undefined,
                currentFilters.priceMax
              )
            }
            className="w-full border rounded px-2 py-1 text-sm"
          />
          <input
            type="number"
            placeholder="Max"
            defaultValue={currentFilters.priceMax}
            onBlur={(e) =>
              updateRange(
                "priceMin",
                "priceMax",
                currentFilters.priceMin,
                e.target.value || undefined
              )
            }
            className="w-full border rounded px-2 py-1 text-sm"
          />
        </div>
      </FilterSection>

      {/* Carat Range */}
      <FilterSection title="Carat">
        <div className="flex gap-2">
          <input
            type="number"
            step="0.01"
            placeholder="Min"
            defaultValue={currentFilters.caratMin}
            onBlur={(e) =>
              updateRange(
                "caratMin",
                "caratMax",
                e.target.value || undefined,
                currentFilters.caratMax
              )
            }
            className="w-full border rounded px-2 py-1 text-sm"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Max"
            defaultValue={currentFilters.caratMax}
            onBlur={(e) =>
              updateRange(
                "caratMin",
                "caratMax",
                currentFilters.caratMin,
                e.target.value || undefined
              )
            }
            className="w-full border rounded px-2 py-1 text-sm"
          />
        </div>
      </FilterSection>

      {/* Shape */}
      <AggFacet
        title="Shape"
        filterKey="shape"
        buckets={(aggregations.shape as AggregationBucket[]) ?? []}
        selected={getSelected("shape")}
        onChange={updateFilter}
      />

      {/* Cut (diamonds) */}
      <AggFacet
        title="Cut"
        filterKey="cut"
        buckets={(aggregations.cut as AggregationBucket[]) ?? []}
        selected={getSelected("cut")}
        onChange={updateFilter}
      />

      {/* Color */}
      <AggFacet
        title="Color"
        filterKey="color"
        buckets={(aggregations.color as AggregationBucket[]) ?? []}
        selected={getSelected("color")}
        onChange={updateFilter}
      />

      {/* Clarity */}
      <AggFacet
        title="Clarity"
        filterKey="clarity"
        buckets={(aggregations.clarity as AggregationBucket[]) ?? []}
        selected={getSelected("clarity")}
        onChange={updateFilter}
      />

      {/* Certificate */}
      <AggFacet
        title="Certificate"
        filterKey="certificate"
        buckets={(aggregations.certificate as AggregationBucket[]) ?? []}
        selected={getSelected("certificate")}
        onChange={updateFilter}
      />

      {/* Origin (gemstones) */}
      <AggFacet
        title="Origin"
        filterKey="origin"
        buckets={(aggregations.origin as AggregationBucket[]) ?? []}
        selected={getSelected("origin")}
        onChange={updateFilter}
      />

      {/* In Stock */}
      <FilterSection title="Availability">
        <CheckboxItem
          label="In Stock Only"
          checked={currentFilters.inStock === "true"}
          onChange={(checked) => {
            const params = new URLSearchParams(searchParams.toString());
            if (checked) params.set("inStock", "true");
            else params.delete("inStock");
            params.set("page", "1");
            router.push(`/store/products?${params.toString()}`);
          }}
        />
      </FilterSection>
    </div>
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="font-medium text-sm mb-2">{title}</h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function AggFacet({
  title,
  filterKey,
  buckets,
  selected,
  onChange,
}: {
  title: string;
  filterKey: string;
  buckets: AggregationBucket[];
  selected: string[];
  onChange: (key: string, value: string, checked: boolean) => void;
}) {
  if (!buckets || buckets.length === 0) return null;
  return (
    <FilterSection title={title}>
      {buckets.slice(0, 10).map((b) => (
        <CheckboxItem
          key={b.value}
          label={`${b.value} (${b.count})`}
          checked={selected.includes(b.value)}
          onChange={(checked) => onChange(filterKey, b.value, checked)}
        />
      ))}
    </FilterSection>
  );
}

function CheckboxItem({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-black">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded"
      />
      <span className={checked ? "font-medium" : "text-gray-600"}>{label}</span>
    </label>
  );
}
