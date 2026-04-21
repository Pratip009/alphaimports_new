// src/lib/services/order.service.ts
import prisma from "@/lib/prisma/client";
import type { CartItem } from "@/types";

export async function createOrderFromCart(
  userId: string,
  addressId: string,
  cartItems: CartItem[],
  stripePaymentId?: string
) {
  if (cartItems.length === 0) throw new Error("Cart is empty");

  // Fetch products + inventory in one query
  const productIds = cartItems.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    include: { inventory: true },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Validate stock availability and compute totals
  let subtotal = 0;
  const validatedItems: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }> = [];

  for (const item of cartItems) {
    const product = productMap.get(item.productId);
    if (!product) throw new Error(`Product ${item.productId} not found`);

    const available = (product.inventory?.stock ?? 0) - (product.inventory?.reserved ?? 0);
    if (available < item.quantity) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }

    const unitPrice = Number(product.salePrice ?? product.price);
    const totalPrice = unitPrice * item.quantity;
    subtotal += totalPrice;

    validatedItems.push({
      productId: item.productId,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
    });
  }

  const tax = subtotal * 0.08; // 8% tax - replace with real tax calculation
  const shippingCost = subtotal > 1000 ? 0 : 25;
  const total = subtotal + tax + shippingCost;

  // Create order + reserve inventory atomically
  const order = await prisma.$transaction(async (tx) => {
    const o = await tx.order.create({
      data: {
        userId,
        addressId,
        subtotal,
        tax,
        shippingCost,
        total,
        stripePaymentId,
        status: "PENDING",
        items: {
          create: validatedItems,
        },
      },
      include: { items: true },
    });

    // Reserve inventory
    for (const item of validatedItems) {
      await tx.inventory.update({
        where: { productId: item.productId },
        data: { reserved: { increment: item.quantity } },
      });
    }

    return o;
  });

  return order;
}

export async function confirmOrder(orderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new Error("Order not found");

    // Deduct from stock, release reservation
    for (const item of order.items) {
      await tx.inventory.update({
        where: { productId: item.productId },
        data: {
          stock: { decrement: item.quantity },
          reserved: { decrement: item.quantity },
        },
      });
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: "CONFIRMED" },
    });
  });
}

export async function listOrders(userId?: string, page = 1, pageSize = 20) {
  const skip = (page - 1) * pageSize;
  const where = userId ? { userId } : {};

  const [orders, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        items: { include: { product: { include: { images: { take: 1 } } } } },
        address: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function updateOrderStatus(
  orderId: string,
  status: string,
  trackingNumber?: string,
  carrier?: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id: orderId },
      data: { status: status as never },
    });

    if (status === "SHIPPED" && trackingNumber) {
      await tx.shipment.upsert({
        where: { orderId },
        create: {
          orderId,
          addressId: order.addressId,
          status: "SHIPPED",
          carrier,
          trackingNumber,
          shippedAt: new Date(),
        },
        update: { status: "SHIPPED", carrier, trackingNumber, shippedAt: new Date() },
      });
    }

    return order;
  });
}
