// src/app/admin/orders/[id]/page.tsx
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma/client";
import { formatCurrency } from "@/lib/utils";
import UpdateOrderStatusForm from "@/components/admin/UpdateOrderStatusForm";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { firstName: true, lastName: true, email: true, phone: true } },
      address: true,
      items: {
        include: {
          product: { select: { name: true, slug: true, images: { take: 1 } } },
        },
      },
      shipment: true,
    },
  });

  if (!order) notFound();

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-semibold">
            Order #{order.orderNumber.slice(-8).toUpperCase()}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Placed on {new Date(order.createdAt).toLocaleDateString("en-US", { dateStyle: "long" })}
          </p>
        </div>
        <UpdateOrderStatusForm
          orderId={order.id}
          currentStatus={order.status}
          currentTracking={order.shipment?.trackingNumber}
          currentCarrier={order.shipment?.carrier}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Items */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="font-semibold mb-4">Items</h2>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  {item.product.images[0] && (
                    <img
                      src={item.product.images[0].url}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{item.product.name}</p>
                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(Number(item.totalPrice))}</p>
                    <p className="text-xs text-gray-400">
                      {formatCurrency(Number(item.unitPrice))} each
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t mt-4 pt-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(Number(order.subtotal))}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{formatCurrency(Number(order.shippingCost))}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{formatCurrency(Number(order.tax))}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t">
                <span>Total</span>
                <span>{formatCurrency(Number(order.total))}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Customer */}
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-semibold mb-3">Customer</h2>
            <p className="text-sm">{order.user.firstName} {order.user.lastName}</p>
            <p className="text-sm text-gray-500">{order.user.email}</p>
            {order.user.phone && (
              <p className="text-sm text-gray-500">{order.user.phone}</p>
            )}
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-semibold mb-3">Shipping Address</h2>
            <address className="text-sm not-italic text-gray-600 space-y-1">
              <p>{order.address.line1}</p>
              {order.address.line2 && <p>{order.address.line2}</p>}
              <p>{order.address.city}, {order.address.state} {order.address.postalCode}</p>
              <p>{order.address.country}</p>
            </address>
          </div>

          {/* Shipment */}
          {order.shipment && (
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="font-semibold mb-3">Shipment</h2>
              <div className="text-sm space-y-1">
                <p><span className="text-gray-500">Status:</span> {order.shipment.status}</p>
                {order.shipment.carrier && (
                  <p><span className="text-gray-500">Carrier:</span> {order.shipment.carrier}</p>
                )}
                {order.shipment.trackingNumber && (
                  <p><span className="text-gray-500">Tracking:</span> {order.shipment.trackingNumber}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
