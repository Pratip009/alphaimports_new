// src/app/admin/page.tsx
import prisma from "@/lib/prisma/client";
import { formatCurrency } from "@/lib/utils";

async function getDashboardStats() {
  const [
    totalProducts,
    totalOrders,
    totalUsers,
    recentOrders,
    lowStockProducts,
    revenue,
  ] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
      },
    }),
    prisma.inventory.findMany({
      where: { stock: { lte: prisma.inventory.fields.lowStockAt } },
      include: { product: { select: { name: true, slug: true } } },
      take: 5,
    }),
    prisma.order.aggregate({
      where: { status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      _sum: { total: true },
    }),
  ]);

  return {
    totalProducts,
    totalOrders,
    totalUsers,
    recentOrders,
    lowStockProducts,
    revenue: Number(revenue._sum.total ?? 0),
  };
}

export default async function AdminDashboard() {
  const stats = await getDashboardStats();

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Dashboard</h1>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Active Products" value={stats.totalProducts.toLocaleString()} />
        <StatCard label="Total Orders" value={stats.totalOrders.toLocaleString()} />
        <StatCard label="Customers" value={stats.totalUsers.toLocaleString()} />
        <StatCard label="Revenue" value={formatCurrency(stats.revenue)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="font-semibold mb-4">Recent Orders</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-2">Order</th>
                <th className="pb-2">Customer</th>
                <th className="pb-2">Status</th>
                <th className="pb-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {stats.recentOrders.map((order) => (
                <tr key={order.id}>
                  <td className="py-2">
                    <a
                      href={`/admin/orders/${order.id}`}
                      className="hover:underline font-mono text-xs"
                    >
                      #{order.orderNumber.slice(-8).toUpperCase()}
                    </a>
                  </td>
                  <td className="py-2">
                    {order.user.firstName} {order.user.lastName}
                  </td>
                  <td className="py-2">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="py-2 text-right">
                    {formatCurrency(Number(order.total))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <a
            href="/admin/orders"
            className="text-sm text-blue-600 hover:underline mt-3 block"
          >
            View all orders →
          </a>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="font-semibold mb-4">Low Stock Alerts</h2>
          {stats.lowStockProducts.length === 0 ? (
            <p className="text-sm text-gray-500">All products have sufficient stock</p>
          ) : (
            <ul className="space-y-2">
              {stats.lowStockProducts.map((inv) => (
                <li key={inv.id} className="flex justify-between text-sm">
                  <a
                    href={`/admin/products/${inv.productId}`}
                    className="hover:underline"
                  >
                    {inv.product.name}
                  </a>
                  <span className="text-red-600 font-medium">{inv.stock} left</span>
                </li>
              ))}
            </ul>
          )}
          <a
            href="/admin/inventory"
            className="text-sm text-blue-600 hover:underline mt-3 block"
          >
            Manage inventory →
          </a>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-700",
    CONFIRMED: "bg-blue-100 text-blue-700",
    PROCESSING: "bg-purple-100 text-purple-700",
    SHIPPED: "bg-indigo-100 text-indigo-700",
    DELIVERED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
        colors[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}
