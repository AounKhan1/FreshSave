import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { pkr } from "@/lib/format";
import { formatPKT } from "@/lib/time";
import { PageHead } from "@/components/dash-shell";

export const metadata: Metadata = { title: "Customers" };

export default async function BakeryCustomers() {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery || bakery.status !== "approved") return <PageHead title="Customers" sub="Customers appear after your first orders." />;
  const res = await db.execute<{ id: number; name: string; phone: string; orders: number; spent: number; last: Date; cancelled: number }>(sql`
    select u.id, u.name, max(o.pickup_phone) as phone, count(*) filter (where o.status <> 'cancelled')::int as orders,
           coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as spent, max(o.created_at) as last,
           count(*) filter (where o.status = 'cancelled')::int as cancelled
    from orders o join users u on u.id = o.customer_id
    where o.bakery_id = ${bakery.id}
    group by u.id, u.name order by max(o.created_at) desc
  `);
  const rows = res.rows;
  return (
    <>
      <PageHead title="Customers" sub={`${rows.length} people have ordered from ${bakery.name}`} />
      {rows.length ? (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[14px]">
            <thead className="border-b border-line bg-cream/50 text-[13px] text-stone">
              <tr><th className="px-4 py-3 font-medium">Customer</th><th className="px-4 py-3 font-medium">Phone</th><th className="px-4 py-3 text-right font-medium">Orders</th><th className="px-4 py-3 text-right font-medium">Spent</th><th className="px-4 py-3 font-medium">Last order</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map(r => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-semibold">{r.name}{r.cancelled > 0 && <span className="ml-2 text-[12px] font-normal text-stone">{r.cancelled} cancelled</span>}</td>
                  <td className="px-4 py-3 num"><a href={`tel:${r.phone}`} className="underline underline-offset-4">{r.phone}</a></td>
                  <td className="px-4 py-3 text-right num">{r.orders}</td>
                  <td className="px-4 py-3 text-right num">{pkr(r.spent)}</td>
                  <td className="px-4 py-3 num">{formatPKT(r.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="panel p-8 text-stone">No customers yet.</p>}
    </>
  );
}
