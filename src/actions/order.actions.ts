// src/actions/order.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { requireAuth, requireManager } from "@/lib/auth";
import {
  createOrderFromCart,
  confirmOrder,
  updateOrderStatus,
} from "@/lib/services/order.service";
import prisma from "@/lib/prisma/client";
import { AddressSchema, CreateOrderSchema } from "@/lib/validations";
import type { CartItem } from "@/types";

// ── Place Order ────────────────────────────────────────────────────────────────
export async function placeOrderAction(
  cartItems: CartItem[],
  addressId: string,
  stripePaymentId?: string
) {
  const user = await requireAuth();

  try {
    const order = await createOrderFromCart(
      user.id,
      addressId,
      cartItems,
      stripePaymentId
    );

    // In production: trigger payment confirmation via Stripe webhook
    // For now, auto-confirm
    if (stripePaymentId) {
      await confirmOrder(order.id);
    }

    revalidatePath("/store/checkout");
    return { success: true, orderId: order.id, orderNumber: order.orderNumber };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to place order";
    return { success: false, error: message };
  }
}

// ── Update Order Status (Admin) ────────────────────────────────────────────────
export async function updateOrderStatusAction(formData: FormData) {
  await requireManager();

  const orderId = formData.get("orderId") as string;
  const status = formData.get("status") as string;
  const trackingNumber = (formData.get("trackingNumber") as string) || undefined;
  const carrier = (formData.get("carrier") as string) || undefined;

  if (!orderId || !status) {
    return { success: false, error: "Missing required fields" };
  }

  try {
    await updateOrderStatus(orderId, status, trackingNumber, carrier);
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath("/admin/orders");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update status";
    return { success: false, error: message };
  }
}

// ── Save Address ───────────────────────────────────────────────────────────────
export async function saveAddressAction(formData: FormData) {
  const user = await requireAuth();

  const raw = {
    label: (formData.get("label") as string) || "Home",
    line1: formData.get("line1") as string,
    line2: (formData.get("line2") as string) || undefined,
    city: formData.get("city") as string,
    state: formData.get("state") as string,
    postalCode: formData.get("postalCode") as string,
    country: (formData.get("country") as string) || "US",
    isDefault: formData.get("isDefault") === "true",
  };

  const parsed = AddressSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  // If setting as default, unset other defaults first
  if (parsed.data.isDefault) {
    await prisma.address.updateMany({
      where: { userId: user.id, isDefault: true },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.create({
    data: { ...parsed.data, userId: user.id },
  });

  revalidatePath("/store/checkout");
  return { success: true, addressId: address.id };
}

// ── Update Inventory (Admin) ───────────────────────────────────────────────────
export async function updateInventoryAction(formData: FormData) {
  await requireManager();

  const inventoryId = formData.get("inventoryId") as string;
  const stock = Number(formData.get("stock"));

  if (!inventoryId || isNaN(stock) || stock < 0) {
    return { success: false, error: "Invalid stock value" };
  }

  const inv = await prisma.inventory.update({
    where: { id: inventoryId },
    data: { stock },
    include: { product: { select: { id: true } } },
  });

  // Sync updated stock to ES
  const { syncProductToES } = await import("@/lib/services/product.service");
  await syncProductToES(inv.product.id);

  revalidatePath("/admin/inventory");
  return { success: true };
}
