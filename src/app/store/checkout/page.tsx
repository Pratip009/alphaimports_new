// src/app/store/checkout/page.tsx
// Server Component wrapper – checks auth, then renders client checkout form

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma/client";
import CheckoutForm from "@/components/store/CheckoutForm";

export default async function CheckoutPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    redirect("/auth/login?redirect=/store/checkout");
  }

  // Fetch user addresses for shipping selection
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { id: "desc" }],
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold mb-8">Checkout</h1>
      <CheckoutForm user={user} addresses={addresses} />
    </div>
  );
}
