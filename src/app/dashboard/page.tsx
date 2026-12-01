import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, gt, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { dailySeries, summary } from "@/lib/analytics";
import { getOrders } from "@/lib/order-queries";
import { orders } from "@/db/schema";
import { pkr, plural } from "@/lib/format";
import { Kpi, PageHead } from "@/components/dash-shell";
import { ColumnChart } from "@/components/charts";
import { BakeryOrderCard } from "@/components/bakery-orders";
import { Countdown, Photo } from "@/components/ui";
import { greetingPKT } from "@/lib/time";

export const metadata: Metadata = { title: "Bakery overview" };

export default async function BakeryOverview() {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery) return <PageHead title="No bakery linked" sub="Contact support@freshsave.pk." />;
  if (bakery.status !== "approved") {
    return (
      <>
        <PageHead title={`Welcome, ${user.name.split(" ")[0]}`} sub="Here’s what happens next." />
        <ol className="grid gap-4 md:grid-cols-3">
          {[["Complete your storefront", "Add a cover photo, description and pickup hours customers will see.", "/dashboard/storefront"], ["Get approved", "We check your details and pickup address.", null], ["List today’s surplus", "Add products with an exact expiry time. They go live instantly.", null]].map(([t, d, href], i) => (
            <li key={t} className="panel p-5">
              <div className="display text-3xl text-gold num">{i + 1}</div>
              <div className="mt-2 font-semibold">{t}</div>
              <p className="mt-1 text-[14px] text-stone">{d}</p>
              {href && <Link href={href} className="btn-dark btn-sm mt-4">Edit storefront</Link>}
            </li>
          ))}
        </ol>
      </>
    );
  }

  const now = new Date();
  const [today, week, series, openOrders, ending, liveCount] = await Promise.all([
    summary(1, bakery.id),
    summary(7, bakery.id),
    dailySeries(14, bakery.id),
    getOrders(and(eq(orders.bakeryId, bakery.id), inArray(orders.status, ["pending", "confirmed", "ready"])), 6),
    db.select().from(products).where(and(eq(products.bakeryId, bakery.id), eq(products.status, "active"), gt(products.quantity, 0), gt(products.expiresAt, now), lte(products.expiresAt, new Date(now.getTime() + 4 * 3600_000)))).orderBy(asc(products.expiresAt)).limit(6),
    db.select({ n: sql<number>`count(*)::int` }).from(products).where(and(eq(products.bakeryId, bakery.id), eq(products.status, "active"), gt(products.quantity, 0), gt(products.expiresAt, now))),
  ]);

  return (
    <>
      <PageHead title={`${greetingPKT()}, ${user.name.split(" ")[0]}`} sub="Today at a glance, in Pakistan time." action={<Link href="/dashboard/products/new" className="btn-dark">Add a product</Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Sales in the last 24 hours" value={pkr(today.revenue)} note={plural(today.orders, "order")} />
        <Kpi label="Orders to handle" value={String(openOrders.length)} note="Pending, confirmed or ready" />
        <Kpi label="Live listings" value={String(liveCount[0].n)} note={`${ending.length} expire within 4 hours`} />
        <Kpi label="Items rescued this week" value={String(week.items)} note={`${pkr(week.revenue)} recovered`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="panel p-6" aria-labelledby="rev">
          <h2 id="rev" className="font-semibold">Revenue, last 14 days</h2>
          <p className="text-[13px] text-stone">Excludes cancelled orders</p>
          <div className="mt-4"><ColumnChart label="Daily revenue, last 14 days" data={series.map(s => ({ label: s.label, value: s.revenue, sub: plural(s.orders, "order") }))} format="pkr" /></div>
        </section>
        <section className="panel p-6" aria-labelledby="ending">
          <div className="flex items-baseline justify-between">
            <h2 id="ending" className="font-semibold">Expiring soon</h2>
            <Link href="/dashboard/products" className="text-[14px] underline underline-offset-4">All products</Link>
          </div>
          {ending.length ? (
            <ul className="mt-4 divide-y divide-line">
              {ending.map(p => (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <Photo src={p.imageUrl} alt="" w={120} className="size-11 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/products/${p.id}/edit`} className="block truncate text-[15px] font-medium hover:underline underline-offset-4">{p.name}</Link>
                    <div className="text-[13px] text-stone num">{p.quantity} left at {pkr(p.discountPrice)}</div>
                  </div>
                  <span className="badge bg-ink text-paper"><Countdown to={p.expiresAt.toISOString()} /></span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-[14px] text-stone">Nothing expires in the next 4 hours.</p>}
        </section>
      </div>

      <section className="mt-8" aria-labelledby="open">
        <div className="flex items-baseline justify-between">
          <h2 id="open" className="display text-2xl">Orders to handle</h2>
          <Link href="/dashboard/orders" className="text-[14px] underline underline-offset-4">All orders</Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {openOrders.length ? openOrders.map(r => <BakeryOrderCard key={r.o.id} r={r} />) : <p className="panel p-6 text-stone">No open orders. New reservations appear here instantly.</p>}
        </div>
      </section>
    </>
  );
}
