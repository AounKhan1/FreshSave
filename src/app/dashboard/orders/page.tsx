import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { getOrders } from "@/lib/order-queries";
import { PageHead } from "@/components/dash-shell";
import { BakeryOrderCard } from "@/components/bakery-orders";

export const metadata: Metadata = { title: "Orders" };

const TABS = [
  { key: "pending", label: "New" },
  { key: "confirmed", label: "Confirmed" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Collected" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export default async function BakeryOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery || bakery.status !== "approved") return <PageHead title="Orders" sub="Orders open once your bakery is approved." />;
  const { status } = await searchParams;
  const active = TABS.find(t => t.key === status)?.key ?? "pending";
  const [list, counts] = await Promise.all([
    getOrders(and(eq(orders.bakeryId, bakery.id), eq(orders.status, active)), 60),
    db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).where(eq(orders.bakeryId, bakery.id)).groupBy(orders.status),
  ]);
  const count = (k: string) => counts.find(c => c.status === k)?.n ?? 0;

  return (
    <>
      <PageHead title="Orders" sub="Confirm new reservations, mark them ready, and hand them over." />
      <nav className="flex flex-wrap gap-2" aria-label="Order status">
        {TABS.map(t => (
          <Link key={t.key} href={`/dashboard/orders?status=${t.key}`} className="chip" aria-current={t.key === active ? "page" : undefined}>
            {t.label} <span className="num opacity-60">{count(t.key)}</span>
          </Link>
        ))}
      </nav>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {list.length ? list.map(r => <BakeryOrderCard key={r.o.id} r={r} />) : (
          <p className="panel p-8 text-stone md:col-span-2">No {TABS.find(t => t.key === active)!.label.toLowerCase()} orders.</p>
        )}
      </div>
    </>
  );
}
