import { eq, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, orders } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { DashShell } from "@/components/dash-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin", "/admin");
  const [[pending], [open]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(bakeries).where(eq(bakeries.status, "pending")),
    db.select({ n: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, ["pending", "confirmed", "ready"])),
  ]);
  const nav = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/bakeries", label: "Bakeries", badge: pending.n },
    { href: "/admin/products", label: "Listings" },
    { href: "/admin/orders", label: "Orders", badge: open.n },
    { href: "/admin/customers", label: "Customers" },
    { href: "/admin/categories", label: "Categories" },
    { href: "/admin/settings", label: "Offers & rules" },
    { href: "/admin/reports", label: "Reports" },
  ];
  return <DashShell nav={nav} title="FreshSave admin" subtitle={user.email}>{children}</DashShell>;
}
