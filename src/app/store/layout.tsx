// src/app/store/layout.tsx
// Route group: (store) – renders for all public store pages
import { getCurrentUser } from "@/lib/auth";
import Header from "@/components/store/Header";
import Footer from "@/components/store/Footer";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server component - fetch user on server
  const user = await getCurrentUser().catch(() => null);

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
