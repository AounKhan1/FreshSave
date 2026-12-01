import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bakeries } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { getSetting, DEFAULT_CAMPAIGN, type Campaign } from "@/lib/queries";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await requireRole("customer", "/checkout");
  const [campaign, list] = await Promise.all([
    getSetting<Campaign>("campaign", DEFAULT_CAMPAIGN),
    db.select({ id: bakeries.id, address: bakeries.address, s: bakeries.pickupStart, e: bakeries.pickupEnd }).from(bakeries).where(eq(bakeries.status, "approved")),
  ]);
  const pickup = Object.fromEntries(list.map(b => [b.id, { address: b.address, window: `${b.s}–${b.e}` }]));
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
      <h1 className="display text-4xl md:text-5xl">Checkout</h1>
      <div className="mt-8">
        <CheckoutForm campaign={campaign} defaults={{ name: user.name, phone: user.phone ?? "" }} pickup={pickup} />
      </div>
    </div>
  );
}
