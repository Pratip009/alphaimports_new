// src/components/admin/AdminSidebar.tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/types";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: "◈" },
  { href: "/admin/products", label: "Products", icon: "💎" },
  { href: "/admin/orders", label: "Orders", icon: "📦" },
  { href: "/admin/inventory", label: "Inventory", icon: "📊" },
  { href: "/admin/users", label: "Users", icon: "👤", adminOnly: true },
];

export default function AdminSidebar({ userRole }: { userRole: UserRole }) {
  const pathname = usePathname();

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col">
      <div className="p-4 border-b border-gray-800">
        <Link href="/store" className="text-sm font-semibold">
          LucentStone
        </Link>
        <p className="text-xs text-gray-400 mt-0.5">Admin Panel</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.filter(
          (item) => !item.adminOnly || userRole === "ADMIN"
        ).map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors ${
                isActive
                  ? "bg-white text-gray-900 font-medium"
                  : "text-gray-300 hover:bg-gray-800"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-800">
        <Link
          href="/store"
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-white"
        >
          ← View Store
        </Link>
      </div>
    </aside>
  );
}
