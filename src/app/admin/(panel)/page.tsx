import type { Metadata } from "next";
import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, products, users } from "@/db/schema";
import { dailySeries, summary, topProducts } from "@/lib/analytics";
import { pkr, plural } from "@/lib/format";
import { Kpi, PageHead } from "@/components/dash-shell";
import { ColumnChart, RankBars } from "@/components/charts";
import { BakeryReview } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminOverview() {
  const now = new Date().toISOString();
  const [s7, series, top, pendingBakeries, counts, perBakery] = await Promise.all([
    summary(7), dailySeries(14), topProducts(7, undefined, 5),
    db.select().from(bakeries).where(eq(bakeries.status, "pending")),
    db.execute<{ customers: number; bakeries: number; live: number; expired_today: number }>(sql`
      select (select count(*) from users where role = 'customer')::int as customers,
             (select count(*) from bakeries where status = 'approved')::int as bakeries,
             (select count(*) from products where status = 'active' and quantity > 0 and expires_at > ${now})::int as live,
             (select count(*) from products where status = 'active' and quantity > 0 and expires_at <= ${now} and expires_at > ${now}::timestamptz - interval '24 hours')::int as expired_today
    `),
    db.execute<{ name: string; revenue: number; orders: number }>(sql`
      select b.name, coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as revenue, count(o.id) filter (where o.status <> 'cancelled')::int as orders
      from bakeries b left join orders o on o.bakery_id = b.id and o.created_at > now() - interval '7 days'
      where b.status = 'approved' group by b.name order by revenue desc
    `),
  ]);
  const c = counts.rows[0];
  return (
    <>
      <PageHead title="Marketplace overview" sub="Last 7 days unless noted. Times in PKT." />
      {pendingBakeries.length > 0 && (
        <section className="mb-8 rounded-2xl bg-cream p-5" aria-labelledby="pend">
          <h2 id="pend" className="font-semibold">{pendingBakeries.length} bakery {pendingBakeries.length === 1 ? "registration needs" : "registrations need"} review</h2>
          <ul className="mt-3 space-y-3">
            {pendingBakeries.map(b => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paper p-4">
                <div><div className="font-semibold">{b.name}</div><div className="text-[13px] text-stone">{b.address}</div></div>
                <BakeryReview id={b.id} name={b.name} status={b.status} featured={b.featured} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Gross order value" value={pkr(s7.revenue)} note={plural(s7.orders, "order")} />
        <Kpi label="Items rescued" value={String(s7.items)} note={`${pkr(s7.saved)} saved by customers`} />
        <Kpi label="Live listings" value={String(c.live)} note={`${c.expired_today} expired unsold in 24h`} />
        <Kpi label="Marketplace" value={`${c.bakeries} bakeries`} note={`${c.customers} customers`} />
      </div>
      <section className="panel mt-6 p-6">
        <h2 className="font-semibold">Order value, last 14 days</h2>
        <div className="mt-4"><ColumnChart label="Daily order value, last 14 days" data={series.map(x => ({ label: x.label, value: x.revenue, sub: plural(x.orders, "order") }))} format="pkr" /></div>
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <div className="flex items-baseline justify-between"><h2 className="font-semibold">Bakeries by order value</h2><Link href="/admin/bakeries" className="text-[14px] underline underline-offset-4">Manage</Link></div>
          <div className="mt-4"><RankBars data={perBakery.rows.map(r => ({ label: r.name, value: r.revenue, sub: plural(r.orders, "order") }))} format="pkr" /></div>
        </section>
        <section className="panel p-6">
          <h2 className="font-semibold">Top products</h2>
          <div className="mt-4"><RankBars data={top.map(t => ({ label: t.name, value: t.qty, sub: t.bakery }))} format="sold" /></div>
        </section>
      </div>
    </>
  );
}
