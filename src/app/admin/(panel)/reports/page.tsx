import type { Metadata } from "next";
import Link from "next/link";
import { categoryMix, dailySeries, summary, topProducts } from "@/lib/analytics";
import { pkr, plural } from "@/lib/format";
import { Kpi, PageHead } from "@/components/dash-shell";
import { ColumnChart, RankBars } from "@/components/charts";

export const metadata: Metadata = { title: "Reports" };

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const d = Number((await searchParams).days);
  const days = [7, 14, 30].includes(d) ? d : 30;
  const [s, series, top, mix] = await Promise.all([summary(days), dailySeries(days), topProducts(days, undefined, 8), categoryMix(days)]);
  const aov = s.orders ? Math.round(s.revenue / s.orders) : 0;
  const cancelRate = s.orders + s.cancelled ? Math.round((s.cancelled / (s.orders + s.cancelled)) * 100) : 0;
  return (
    <>
      <PageHead title="Reports" sub={`Last ${days} days, Pakistan time`} action={
        <div className="flex flex-wrap gap-2">
          {[7, 14, 30].map(n => <Link key={n} href={`/admin/reports?days=${n}`} className="chip" aria-current={n === days ? "page" : undefined}>{n} days</Link>)}
          <a href={`/api/reports/orders.csv?days=${days}`} className="btn-dark btn-sm">Download CSV</a>
        </div>
      } />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Gross order value" value={pkr(s.revenue)} note={plural(s.orders, "order")} />
        <Kpi label="Average order" value={pkr(aov)} />
        <Kpi label="Items rescued" value={String(s.items)} note={`${s.customers} customers`} />
        <Kpi label="Cancellation rate" value={`${cancelRate}%`} note={`${s.cancelled} cancelled`} />
      </div>
      <section className="panel mt-6 p-6">
        <h2 className="font-semibold">Items rescued per day</h2>
        <div className="mt-4"><ColumnChart label={`Items rescued per day, last ${days} days`} data={series.map(x => ({ label: x.label, value: x.items, sub: pkr(x.revenue) }))} format="items" /></div>
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6"><h2 className="font-semibold">Top products</h2><div className="mt-4"><RankBars data={top.map(t => ({ label: t.name, value: t.qty, sub: `${t.bakery}, ${pkr(t.revenue)}` }))} format="sold" /></div></section>
        <section className="panel p-6"><h2 className="font-semibold">Order value by category</h2><div className="mt-4"><RankBars data={mix.map(m => ({ label: m.name, value: m.revenue, sub: plural(m.qty, "item") }))} format="pkr" /></div></section>
      </div>
    </>
  );
}
