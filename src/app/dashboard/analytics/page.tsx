import type { Metadata } from "next";
import Link from "next/link";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { categoryMix, dailySeries, summary, topProducts } from "@/lib/analytics";
import { pkr, plural } from "@/lib/format";
import { Kpi, PageHead } from "@/components/dash-shell";
import { ColumnChart, RankBars } from "@/components/charts";

export const metadata: Metadata = { title: "Sales analytics" };

export default async function BakeryAnalytics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery || bakery.status !== "approved") return <PageHead title="Sales analytics" sub="Analytics appear once you start selling." />;
  const d = Number((await searchParams).days);
  const days = [7, 14, 30].includes(d) ? d : 14;
  const [s, series, top, mix] = await Promise.all([summary(days, bakery.id), dailySeries(days, bakery.id), topProducts(days, bakery.id), categoryMix(days, bakery.id)]);
  const completion = s.orders + s.cancelled ? Math.round((s.completed / (s.orders + s.cancelled)) * 100) : 0;

  return (
    <>
      <PageHead title="Sales analytics" sub={`Last ${days} days, Pakistan time`} action={
        <nav className="flex gap-2" aria-label="Period">
          {[7, 14, 30].map(n => <Link key={n} href={`/dashboard/analytics?days=${n}`} className="chip" aria-current={n === days ? "page" : undefined}>{n} days</Link>)}
        </nav>
      } />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Revenue recovered" value={pkr(s.revenue)} note={plural(s.orders, "order")} />
        <Kpi label="Items rescued" value={String(s.items)} note="Would otherwise be waste" />
        <Kpi label="Customer savings" value={pkr(s.saved)} note="Versus full price" />
        <Kpi label="Collected" value={`${completion}%`} note={`${s.cancelled} cancelled`} />
      </div>
      <section className="panel mt-6 p-6">
        <h2 className="font-semibold">Daily revenue</h2>
        <div className="mt-4"><ColumnChart label={`Daily revenue, last ${days} days`} data={series.map(x => ({ label: x.label, value: x.revenue, sub: `${plural(x.orders, "order")}, ${plural(x.items, "item")}` }))} format="pkr" /></div>
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="font-semibold">Best sellers</h2>
          <p className="text-[13px] text-stone">By items sold</p>
          <div className="mt-4"><RankBars data={top.map(t => ({ label: t.name, value: t.qty, sub: pkr(t.revenue) }))} format="sold" /></div>
        </section>
        <section className="panel p-6">
          <h2 className="font-semibold">Revenue by category</h2>
          <p className="text-[13px] text-stone">Where your surplus sells best</p>
          <div className="mt-4"><RankBars data={mix.map(m => ({ label: m.name, value: m.revenue, sub: plural(m.qty, "item") }))} format="pkr" /></div>
        </section>
      </div>
    </>
  );
}
