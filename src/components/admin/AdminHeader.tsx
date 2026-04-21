// src/components/admin/AdminHeader.tsx
import { logoutAction } from "@/actions/auth.actions";
import type { AuthUser } from "@/types";

export default function AdminHeader({ user }: { user: AuthUser }) {
  return (
    <header className="h-14 bg-white border-b px-6 flex items-center justify-between">
      <div />
      <div className="flex items-center gap-4 text-sm">
        <span className="text-gray-500">
          {user.firstName} {user.lastName}
        </span>
        <span className="px-2 py-0.5 bg-gray-100 rounded text-xs font-medium">
          {user.role}
        </span>
        <form action={logoutAction}>
          <button type="submit" className="text-gray-400 hover:text-black">
            Logout
          </button>
        </form>
      </div>
    </header>
  );
}
