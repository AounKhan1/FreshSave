import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { DashShell } from "@/components/dash-shell";

export const dynamic = "force-dynamic";

export default async function BakeryLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("bakery", "/dashboard");
  const bakery = await getOwnBakery(user.id);
  let open = 0;
  if (bakery) {
    const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(orders).where(and(eq(orders.bakeryId, bakery.id), inArray(orders.status, ["pending", "confirmed", "ready"])));
    open = r.n;
  }
  const nav = [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/orders", label: "Orders", badge: open },
    { href: "/dashboard/products", label: "Products & inventory" },
    { href: "/dashboard/analytics", label: "Sales analytics" },
    { href: "/dashboard/customers", label: "Customers" },
    { href: "/dashboard/storefront", label: "Storefront" },
  ];
  return (
    <DashShell nav={nav} title={bakery?.name ?? "Your bakery"} subtitle={bakery ? `${bakery.area}, ${bakery.city}` : user.email}>
      {bakery && bakery.status !== "approved" && (
        <div role="status" className={`mb-8 rounded-2xl p-5 ${bakery.status === "pending" ? "bg-cream" : "bg-danger/5 border border-danger/30"}`}>
          <p className="font-semibold">
            {bakery.status === "pending" && "Your bakery is waiting for approval."}
            {bakery.status === "rejected" && "Your registration was not approved."}
            {bakery.status === "suspended" && "Your storefront is suspended."}
          </p>
          <p className="mt-1 text-[15px] text-stone">
            {bakery.status === "pending" && "The FreshSave team reviews new bakeries within one working day. Meanwhile you can complete your storefront profile. Listings and orders unlock once you’re approved."}
            {bakery.status === "rejected" && (bakery.rejectionReason || "Contact support@freshsave.pk for details.")}
            {bakery.status === "suspended" && "Your listings are hidden from customers. Contact support@freshsave.pk."}
          </p>
        </div>
      )}
      {children}
    </DashShell>
  );
}
