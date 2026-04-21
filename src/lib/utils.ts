// src/lib/utils.ts

export function generateSlug(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").map((v) => v.trim()).filter(Boolean);
}

export function buildSearchFiltersFromParams(
  params: Record<string, string | string[] | undefined>
) {
  return {
    type: params.type as "DIAMOND" | "GEMSTONE" | undefined,
    priceMin: params.priceMin ? Number(params.priceMin) : undefined,
    priceMax: params.priceMax ? Number(params.priceMax) : undefined,
    caratMin: params.caratMin ? Number(params.caratMin) : undefined,
    caratMax: params.caratMax ? Number(params.caratMax) : undefined,
    mmMin: params.mmMin ? Number(params.mmMin) : undefined,
    mmMax: params.mmMax ? Number(params.mmMax) : undefined,
    cut: parseCommaSeparated(params.cut as string),
    color: parseCommaSeparated(params.color as string),
    clarity: parseCommaSeparated(params.clarity as string),
    shape: parseCommaSeparated(params.shape as string),
    fluorescence: parseCommaSeparated(params.fluorescence as string),
    certificate: parseCommaSeparated(params.certificate as string),
    origin: parseCommaSeparated(params.origin as string),
    treatment: parseCommaSeparated(params.treatment as string),
    species: parseCommaSeparated(params.species as string),
    variety: parseCommaSeparated(params.variety as string),
    inStock: params.inStock === "true",
    isFeatured: params.isFeatured === "true",
  };
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; hasMore: boolean } {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    hasMore: start + pageSize < items.length,
  };
}
