// prisma/seed.ts
// Seeds the database with sample diamonds and gemstones.
// Usage: npx tsx prisma/seed.ts

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // ── Admin user ─────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin123456", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@lucentstone.com" },
    update: {},
    create: {
      email: "admin@lucentstone.com",
      passwordHash: adminPassword,
      firstName: "Admin",
      lastName: "User",
      role: "ADMIN",
      emailVerified: true,
    },
  });
  console.log("✓ Admin user:", admin.email);

  // ── Sample customer ────────────────────────────────────────────────────────
  const customerPassword = await bcrypt.hash("customer123", 12);
  const customer = await prisma.user.upsert({
    where: { email: "customer@example.com" },
    update: {},
    create: {
      email: "customer@example.com",
      passwordHash: customerPassword,
      firstName: "Jane",
      lastName: "Doe",
      role: "CUSTOMER",
      emailVerified: true,
    },
  });

  // ── Sample address ─────────────────────────────────────────────────────────
  await prisma.address.upsert({
    where: { id: "seed-address-1" },
    update: {},
    create: {
      id: "seed-address-1",
      userId: customer.id,
      label: "Home",
      line1: "123 Diamond Ave",
      city: "New York",
      state: "NY",
      postalCode: "10001",
      country: "US",
      isDefault: true,
    },
  });

  // ── Sample diamonds ────────────────────────────────────────────────────────
  const diamonds = [
    {
      name: "1.02ct Round Brilliant Diamond",
      slug: "1-02ct-round-brilliant-diamond",
      sku: "DIA-001",
      price: 6500,
      attributes: {
        carat: 1.02,
        cut: "Excellent",
        color: "F",
        clarity: "VS1",
        shape: "Round",
        fluorescence: "None",
        certificate: "GIA",
        certificateNumber: "2141438161",
        mmLength: 6.43,
        mmWidth: 6.46,
        mmDepth: 3.95,
        depthPercent: 61.4,
        tablePercent: 57,
        polish: "Excellent",
        symmetry: "Excellent",
      },
      stock: 1,
    },
    {
      name: "0.75ct Princess Cut Diamond",
      slug: "0-75ct-princess-cut-diamond",
      sku: "DIA-002",
      price: 3200,
      attributes: {
        carat: 0.75,
        cut: "Very Good",
        color: "G",
        clarity: "SI1",
        shape: "Princess",
        fluorescence: "Faint",
        certificate: "GIA",
        mmLength: 5.42,
        mmWidth: 5.38,
        mmDepth: 3.71,
      },
      stock: 2,
    },
    {
      name: "2.15ct Oval Diamond",
      slug: "2-15ct-oval-diamond",
      sku: "DIA-003",
      price: 18500,
      isFeatured: true,
      attributes: {
        carat: 2.15,
        cut: "Excellent",
        color: "E",
        clarity: "VVS2",
        shape: "Oval",
        fluorescence: "None",
        certificate: "GIA",
        mmLength: 10.12,
        mmWidth: 7.08,
        mmDepth: 4.31,
      },
      stock: 1,
    },
    {
      name: "1.50ct Cushion Cut Diamond",
      slug: "1-50ct-cushion-cut-diamond",
      sku: "DIA-004",
      price: 9800,
      attributes: {
        carat: 1.5,
        cut: "Excellent",
        color: "H",
        clarity: "VS2",
        shape: "Cushion",
        fluorescence: "Medium",
        certificate: "GIA",
        mmLength: 7.12,
        mmWidth: 6.98,
        mmDepth: 4.45,
      },
      stock: 1,
    },
  ];

  for (const d of diamonds) {
    const { stock, ...data } = d;
    const product = await prisma.product.upsert({
      where: { slug: data.slug },
      update: {},
      create: {
        ...data,
        type: "DIAMOND",
        isActive: true,
        isFeatured: ("isFeatured" in data && data.isFeatured) || false,
        inventory: { create: { stock, lowStockAt: 1 } },
      },
    });
    console.log("✓ Diamond:", product.name);
  }

  // ── Sample gemstones ───────────────────────────────────────────────────────
  const gemstones = [
    {
      name: "3.42ct Burma Ruby - Unheated",
      slug: "3-42ct-burma-ruby-unheated",
      sku: "GEM-001",
      price: 45000,
      isFeatured: true,
      attributes: {
        carat: 3.42,
        species: "Corundum",
        variety: "Ruby",
        color: "Vivid Red",
        origin: "Burma (Myanmar)",
        treatment: "None (Unheated)",
        shape: "Oval",
        certificate: "GRS",
        certificateNumber: "GRS2023-012345",
        mmLength: 9.1,
        mmWidth: 7.4,
        mmDepth: 4.8,
      },
      stock: 1,
    },
    {
      name: "5.18ct Ceylon Sapphire",
      slug: "5-18ct-ceylon-sapphire",
      sku: "GEM-002",
      price: 32000,
      attributes: {
        carat: 5.18,
        species: "Corundum",
        variety: "Sapphire",
        color: "Royal Blue",
        origin: "Ceylon (Sri Lanka)",
        treatment: "Heated",
        shape: "Cushion",
        certificate: "GIA",
        mmLength: 10.2,
        mmWidth: 8.9,
        mmDepth: 5.7,
      },
      stock: 1,
    },
    {
      name: "2.80ct Colombian Emerald",
      slug: "2-80ct-colombian-emerald",
      sku: "GEM-003",
      price: 22000,
      isFeatured: true,
      attributes: {
        carat: 2.8,
        species: "Beryl",
        variety: "Emerald",
        color: "Vivid Green",
        origin: "Colombia (Muzo)",
        treatment: "Minor Oil",
        shape: "Emerald Cut",
        certificate: "Gübelin",
        mmLength: 9.8,
        mmWidth: 7.5,
        mmDepth: 5.2,
      },
      stock: 1,
    },
    {
      name: "4.55ct Paraíba Tourmaline",
      slug: "4-55ct-paraiba-tourmaline",
      sku: "GEM-004",
      price: 68000,
      isFeatured: true,
      attributes: {
        carat: 4.55,
        species: "Tourmaline",
        variety: "Paraíba Tourmaline",
        color: "Neon Blue-Green",
        origin: "Brazil (Paraíba)",
        treatment: "Heated",
        shape: "Oval",
        certificate: "GRS",
        mmLength: 11.2,
        mmWidth: 8.8,
        mmDepth: 5.9,
      },
      stock: 1,
    },
    {
      name: "1.95ct Alexandrite",
      slug: "1-95ct-alexandrite",
      sku: "GEM-005",
      price: 29500,
      attributes: {
        carat: 1.95,
        species: "Chrysoberyl",
        variety: "Alexandrite",
        color: "Green (daylight) / Purplish Red (incandescent)",
        origin: "Brazil",
        treatment: "None",
        shape: "Oval",
        certificate: "GIA",
        mmLength: 8.2,
        mmWidth: 6.5,
        mmDepth: 5.1,
      },
      stock: 1,
    },
  ];

  for (const g of gemstones) {
    const { stock, isFeatured, ...data } = g;
    const product = await prisma.product.upsert({
      where: { slug: data.slug },
      update: {},
      create: {
        ...data,
        type: "GEMSTONE",
        isActive: true,
        isFeatured: isFeatured || false,
        inventory: { create: { stock, lowStockAt: 1 } },
      },
    });
    console.log("✓ Gemstone:", product.name);
  }

  console.log("\n✓ Seed complete!");
  console.log("Admin login: admin@lucentstone.com / admin123456");
  console.log("Customer login: customer@example.com / customer123");
  console.log(
    "\nNext step: run 'npm run es:setup && npm run es:index' to sync to Elasticsearch"
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
