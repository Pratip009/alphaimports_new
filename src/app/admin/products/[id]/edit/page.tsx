// src/app/admin/products/[id]/edit/page.tsx
import { notFound } from "next/navigation";
import { getProductById } from "@/lib/services/product.service";
import ProductForm from "@/components/admin/ProductForm";

export default async function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  const product = await getProductById(params.id);
  if (!product) notFound();

  // Serialize Decimal fields from Prisma
  const serialized = {
    ...product,
    price: Number(product.price),
    salePrice: product.salePrice ? Number(product.salePrice) : undefined,
    inventory: product.inventory
      ? {
          stock: product.inventory.stock,
          reserved: product.inventory.reserved,
          lowStockAt: product.inventory.lowStockAt,
        }
      : undefined,
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Edit Product</h1>
      <ProductForm mode="edit" product={serialized} />
    </div>
  );
}
