// src/app/admin/layout.tsx
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";

export const dynamic = "force-dynamic"; // Admin pages are never cached

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser().catch(() => null);

  // Role-based access: only ADMIN and MANAGER can access the admin panel
  if (!user || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
    redirect("/auth/login?redirect=/admin");
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <AdminSidebar userRole={user.role} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <AdminHeader user={user} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
