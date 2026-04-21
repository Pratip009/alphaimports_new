// src/components/store/Header.tsx
"use client";

import Link from "next/link";
import { useCartStore } from "@/hooks/useCart";
import { logoutAction } from "@/actions/auth.actions";
import type { AuthUser } from "@/types";

export default function Header({ user }: { user: AuthUser | null }) {
  const itemCount = useCartStore((s) => s.itemCount);

  return (
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/store" className="font-semibold text-xl tracking-tight">
          LucentStone
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm">
          <Link href="/store/products?type=DIAMOND" className="hover:underline">
            Diamonds
          </Link>
          <Link href="/store/products?type=GEMSTONE" className="hover:underline">
            Gemstones
          </Link>
          <Link href="/store/products" className="hover:underline">
            All Stones
          </Link>
        </nav>

        <div className="flex items-center gap-4 text-sm">
          <Link href="/store/cart" className="relative">
            Cart
            {itemCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-black text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-gray-500">
                {user.firstName}
              </span>
              {(user.role === "ADMIN" || user.role === "MANAGER") && (
                <Link href="/admin" className="text-blue-600 hover:underline">
                  Admin
                </Link>
              )}
              <form action={logoutAction}>
                <button type="submit" className="text-gray-400 hover:text-black">
                  Logout
                </button>
              </form>
            </div>
          ) : (
            <Link href="/auth/login" className="hover:underline">
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
