// src/app/admin/inventory/page.tsx
import prisma from "@/lib/prisma/client";
import Link from "next/link";
import InventoryUpdateForm from "@/components/admin/InventoryUpdateForm";

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: { page?: string; low?: string };
}) {
  const page = Number(searchParams.page) || 1;
  const showLowOnly = searchParams.low === "true";
  const pageSize = 25;
  const skip = (page - 1) * pageSize;

  const where = showLowOnly
    ? { stock: { lte: prisma.inventory.fields.lowStockAt } }
    : {};

  const [inventoryItems, total] = await prisma.$transaction([
    prisma.inventory.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { stock: "asc" }, // low stock first
      include: {
        product: {
          select: { id: true, name: true, sku: true, type: true, isActive: true },
        },
      },
    }),
    prisma.inventory.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Inventory ({total})</h1>
        <div className="flex gap-2">
          <Link
            href="/admin/inventory"
            className={`px-3 py-1.5 border rounded text-sm ${!showLowOnly ? "bg-black text-white border-black" : "hover:bg-gray-50"}`}
          >
            All
          </Link>
          <Link
            href="/admin/inventory?low=true"
            className={`px-3 py-1.5 border rounded text-sm ${showLowOnly ? "bg-red-600 text-white border-red-600" : "hover:bg-gray-50"}`}
          >
            Low Stock Only
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">SKU</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Stock</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Reserved</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Available</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {inventoryItems.map((inv) => {
              const available = inv.stock - inv.reserved;
              const isLow = inv.stock <= inv.lowStockAt;
              return (
                <tr key={inv.id} className={isLow ? "bg-red-50" : "hover:bg-gray-50"}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/products/${inv.product.id}/edit`}
                      className="font-medium hover:underline"
                    >
                      {inv.product.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {inv.product.sku}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{inv.product.type}</td>
                  <td className="px-4 py-3">
                    <span className={isLow ? "text-red-600 font-bold" : ""}>{inv.stock}</span>
                  </td>
                  <td className="px-4 py-3 text-yellow-600">{inv.reserved}</td>
                  <td className="px-4 py-3 font-medium">{available}</td>
                  <td className="px-4 py-3">
                    <InventoryUpdateForm inventoryId={inv.id} currentStock={inv.stock} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="px-4 py-3 border-t flex justify-between items-center text-sm">
          <span className="text-gray-500">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`/admin/inventory?page=${page - 1}${showLowOnly ? "&low=true" : ""}`} className="px-3 py-1 border rounded hover:bg-gray-50">Previous</Link>
            )}
            {page < totalPages && (
              <Link href={`/admin/inventory?page=${page + 1}${showLowOnly ? "&low=true" : ""}`} className="px-3 py-1 border rounded hover:bg-gray-50">Next</Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
