// src/actions/product.actions.ts
"use server";

// Server Actions replace API routes for mutations.
// They run server-side, so all DB/ES operations are secure.
// Called directly from Client Components via form actions or event handlers.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireManager } from "@/lib/auth";
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "@/lib/services/product.service";
import {
  CreateProductSchema,
  UpdateProductSchema,
} from "@/lib/validations";

// ── Create Product ─────────────────────────────────────────────────────────────
export async function createProductAction(formData: FormData) {
  await requireManager();

  const raw = {
    name: formData.get("name") as string,
    description: formData.get("description") as string,
    type: formData.get("type") as "DIAMOND" | "GEMSTONE",
    price: Number(formData.get("price")),
    salePrice: formData.get("salePrice") ? Number(formData.get("salePrice")) : undefined,
    sku: formData.get("sku") as string,
    isActive: formData.get("isActive") === "true",
    isFeatured: formData.get("isFeatured") === "true",
    attributes: JSON.parse((formData.get("attributes") as string) || "{}"),
    stock: Number(formData.get("stock") || 0),
    lowStockAt: Number(formData.get("lowStockAt") || 3),
  };

  const parsed = CreateProductSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const product = await createProduct(parsed.data);
    revalidatePath("/admin/products");
    revalidatePath("/store/products");
    return { success: true, productId: product.id };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create product";
    return { success: false, error: message };
  }
}

// ── Update Product ─────────────────────────────────────────────────────────────
export async function updateProductAction(id: string, formData: FormData) {
  await requireManager();

  const raw = {
    name: formData.get("name") as string,
    description: (formData.get("description") as string) || undefined,
    type: formData.get("type") as "DIAMOND" | "GEMSTONE",
    price: Number(formData.get("price")),
    salePrice: formData.get("salePrice") ? Number(formData.get("salePrice")) : undefined,
    sku: formData.get("sku") as string,
    isActive: formData.get("isActive") === "true",
    isFeatured: formData.get("isFeatured") === "true",
    attributes: JSON.parse((formData.get("attributes") as string) || "{}"),
    stock: formData.get("stock") !== null ? Number(formData.get("stock")) : undefined,
    lowStockAt: formData.get("lowStockAt") ? Number(formData.get("lowStockAt")) : undefined,
  };

  const parsed = UpdateProductSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await updateProduct(id, parsed.data);
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${id}/edit`);
    revalidatePath("/store/products");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update product";
    return { success: false, error: message };
  }
}

// ── Delete Product ─────────────────────────────────────────────────────────────
export async function deleteProductAction(id: string) {
  await requireManager();

  try {
    await deleteProduct(id);
    revalidatePath("/admin/products");
    revalidatePath("/store/products");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete product";
    return { success: false, error: message };
  }
}

// ── Add Product Image ──────────────────────────────────────────────────────────
export async function addProductImageAction(
  productId: string,
  imageData: {
    cloudinaryId: string;
    url: string;
    altText?: string;
    width?: number;
    height?: number;
    position?: number;
  }
) {
  await requireManager();

  const { prisma } = await import("@/lib/prisma/client");

  // Use default export
  const db = (await import("@/lib/prisma/client")).default;

  await db.productImage.create({
    data: {
      productId,
      cloudinaryId: imageData.cloudinaryId,
      url: imageData.url,
      altText: imageData.altText,
      width: imageData.width,
      height: imageData.height,
      position: imageData.position ?? 0,
    },
  });

  // Trigger ES sync
  const { syncProductToES } = await import("@/lib/services/product.service");
  await syncProductToES(productId);

  revalidatePath(`/admin/products/${productId}/edit`);
  return { success: true };
}

// ── Remove Product Image ───────────────────────────────────────────────────────
export async function removeProductImageAction(
  productId: string,
  imageId: string,
  cloudinaryId: string
) {
  await requireManager();

  const db = (await import("@/lib/prisma/client")).default;
  const { deleteCloudinaryImage } = await import("@/lib/cloudinary");

  await db.productImage.delete({ where: { id: imageId } });
  await deleteCloudinaryImage(cloudinaryId);

  const { syncProductToES } = await import("@/lib/services/product.service");
  await syncProductToES(productId);

  revalidatePath(`/admin/products/${productId}/edit`);
  return { success: true };
}
