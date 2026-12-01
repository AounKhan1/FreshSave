import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { getSetting, DEFAULT_CAMPAIGN, type Campaign } from "@/lib/queries";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Your cart" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const [user, campaign] = await Promise.all([getUser(), getSetting<Campaign>("campaign", DEFAULT_CAMPAIGN)]);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
      <h1 className="display text-4xl md:text-5xl">Your cart</h1>
      <div className="mt-8">
        <CartView campaign={campaign} signedInAs={user ? (user.role === "customer" ? "customer" : "other") : null} />
      </div>
    </div>
  );
}
