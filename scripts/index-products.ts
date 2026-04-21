// scripts/index-products.ts
// Full re-index: reads all products from PostgreSQL and bulk-indexes to ES.
// Use for: initial setup, schema changes, disaster recovery.
// Usage: npx tsx scripts/index-products.ts
//
// For ongoing sync: the product.service.ts syncProductToES() is called
// after every write. This script is only for full rebuilds.

import prisma from "../src/lib/prisma/client";
import { bulkIndexProducts } from "../src/lib/elasticsearch/search";
import { esClient, PRODUCTS_INDEX } from "../src/lib/elasticsearch/client";
import { PRODUCTS_MAPPING } from "../src/lib/elasticsearch/mappings";

const BATCH_SIZE = 100;

async function reindex() {
  console.log("Starting full re-index...");
  const startTime = Date.now();

  // 1. Re-create index with latest mappings
  console.log("Recreating index with fresh mappings...");
  const tempIndex = `${PRODUCTS_INDEX}_${Date.now()}`;

  await esClient.indices.create({
    index: tempIndex,
    ...PRODUCTS_MAPPING,
  });
  console.log(`✓ Temp index created: ${tempIndex}`);

  // 2. Count total products
  const totalProducts = await prisma.product.count();
  console.log(`Total products to index: ${totalProducts}`);

  // 3. Batch process all products
  let indexed = 0;
  let cursor: string | undefined;

  while (true) {
    const products = await prisma.product.findMany({
      take: BATCH_SIZE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: "asc" },
      include: {
        images: { orderBy: { position: "asc" } },
        inventory: true,
      },
    });

    if (products.length === 0) break;

    const esDocs = products.map((product) => ({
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
    }));

    // Index to temp index
    const ops = esDocs.flatMap((doc) => [
      { index: { _index: tempIndex, _id: doc.id } },
      doc,
    ]);
    const { errors } = await esClient.bulk({ operations: ops });
    if (errors) {
      console.warn(`Batch had errors — check ES logs`);
    }

    indexed += products.length;
    cursor = products[products.length - 1].id;
    console.log(`  Indexed ${indexed}/${totalProducts}...`);
  }

  // 4. Atomic alias swap (zero downtime)
  const aliasExists = await esClient.indices.existsAlias({
    name: PRODUCTS_INDEX,
  });

  if (aliasExists) {
    // Get current index behind alias
    const aliases = await esClient.indices.getAlias({ name: PRODUCTS_INDEX });
    const oldIndices = Object.keys(aliases);

    // Swap alias atomically
    await esClient.indices.updateAliases({
      actions: [
        ...oldIndices.map((idx) => ({
          remove: { index: idx, alias: PRODUCTS_INDEX },
        })),
        { add: { index: tempIndex, alias: PRODUCTS_INDEX } },
      ],
    });

    // Delete old indices
    for (const oldIdx of oldIndices) {
      await esClient.indices.delete({ index: oldIdx });
      console.log(`✓ Deleted old index: ${oldIdx}`);
    }
  } else {
    // First time: create alias pointing to temp index
    await esClient.indices.putAlias({
      index: tempIndex,
      name: PRODUCTS_INDEX,
    });
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n✓ Re-index complete: ${indexed} products in ${elapsed}s`);

  await prisma.$disconnect();
}

reindex().catch((err) => {
  console.error("Re-index failed:", err);
  process.exit(1);
});
