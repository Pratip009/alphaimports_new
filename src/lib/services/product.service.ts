// src/lib/services/product.service.ts
// Business logic layer - sits between API/actions and DB/ES
// Handles: DB writes + ES sync trigger

import prisma from "@/lib/prisma/client";
import { indexProduct, deleteProductFromIndex } from "@/lib/elasticsearch/search";
import { cache, CacheKeys } from "@/lib/redis";
import { generateSlug } from "@/lib/utils";
import type { CreateProductSchema, UpdateProductSchema } from "@/lib/validations";
import type { z } from "zod";

type CreateProductData = z.infer<typeof import("@/lib/validations").CreateProductSchema>;
type UpdateProductData = z.infer<typeof import("@/lib/validations").UpdateProductSchema>;

// ── Create product ─────────────────────────────────────────────────────────────
export async function createProduct(data: CreateProductData) {
  const slug = await generateUniqueSlug(data.name);

  const product = await prisma.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        slug,
        name: data.name,
        description: data.description,
        type: data.type,
        price: data.price,
        salePrice: data.salePrice,
        sku: data.sku,
        isActive: data.isActive ?? true,
        isFeatured: data.isFeatured ?? false,
        attributes: data.attributes as object,
        inventory: {
          create: {
            stock: data.stock ?? 0,
            lowStockAt: data.lowStockAt ?? 3,
          },
        },
      },
      include: {
        images: true,
        inventory: true,
      },
    });

    // Queue ES sync
    await tx.eSSyncLog.create({
      data: { productId: p.id, action: "upsert" },
    });

    return p;
  });

  // Sync to ES immediately (in production, use a background job/queue)
  await syncProductToES(product.id);

  // Invalidate cache
  await cache.delPattern("products:*");

  return product;
}

// ── Update product ─────────────────────────────────────────────────────────────
export async function updateProduct(id: string, data: UpdateProductData) {
  const product = await prisma.$transaction(async (tx) => {
    const p = await tx.product.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.type && { type: data.type }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.salePrice !== undefined && { salePrice: data.salePrice }),
        ...(data.sku && { sku: data.sku }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
        ...(data.attributes && { attributes: data.attributes as object }),
      },
      include: { images: true, inventory: true },
    });

    if (data.stock !== undefined) {
      await tx.inventory.update({
        where: { productId: id },
        data: { stock: data.stock },
      });
    }

    await tx.eSSyncLog.create({
      data: { productId: id, action: "upsert" },
    });

    return p;
  });

  await syncProductToES(product.id);
  await cache.del(CacheKeys.product(product.slug));
  await cache.delPattern("products:*");

  return product;
}

// ── Delete product ─────────────────────────────────────────────────────────────
export async function deleteProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    select: { slug: true },
  });

  await prisma.product.delete({ where: { id } });
  await deleteProductFromIndex(id);

  if (product) {
    await cache.del(CacheKeys.product(product.slug));
    await cache.delPattern("products:*");
  }
}

// ── Get product for admin (from DB - authoritative source) ─────────────────────
export async function getProductById(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: { images: { orderBy: { position: "asc" } }, inventory: true },
  });
}

// ── List products for admin (from DB with pagination) ─────────────────────────
export async function listProductsForAdmin(page = 1, pageSize = 20) {
  const skip = (page - 1) * pageSize;
  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: { images: { take: 1 }, inventory: true },
    }),
    prisma.product.count(),
  ]);

  return { products, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

// ── Sync product to Elasticsearch ─────────────────────────────────────────────
// This function is called after every write operation
// In production: use a message queue (BullMQ, SQS) for reliable delivery
export async function syncProductToES(productId: string): Promise<void> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      images: { orderBy: { position: "asc" } },
      inventory: true,
    },
  });

  if (!product) return;

  const esDoc = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description ?? undefined,
    type: product.type,
    price: Number(product.price),
    salePrice: product.salePrice ? Number(product.salePrice) : undefined,
    sku: product.sku,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    stock: product.inventory?.stock ?? 0,
    primaryImage: product.images[0]?.url,
    images: product.images.map((img) => ({
      url: img.url,
      altText: img.altText ?? undefined,
      position: img.position,
    })),
    attributes: product.attributes as Record<string, unknown>,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };

  await indexProduct(esDoc);

  // Mark sync log as synced
  await prisma.eSSyncLog.updateMany({
    where: { productId, synced: false },
    data: { synced: true },
  });
}

// ── Helper: generate unique slug ──────────────────────────────────────────────
async function generateUniqueSlug(name: string): Promise<string> {
  let slug = generateSlug(name);
  let suffix = 0;

  while (true) {
    const existing = await prisma.product.findUnique({
      where: { slug: suffix === 0 ? slug : `${slug}-${suffix}` },
    });
    if (!existing) break;
    suffix++;
  }

  return suffix === 0 ? slug : `${slug}-${suffix}`;
}
