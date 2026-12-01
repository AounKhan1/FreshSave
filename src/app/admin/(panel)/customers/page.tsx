import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { pkr } from "@/lib/format";
import { formatPKT } from "@/lib/time";
import { PageHead } from "@/components/dash-shell";
import { UserStatusButton } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const res = await db.execute<{ id: number; name: string; email: string; phone: string; city: string; status: "active" | "suspended"; created_at: Date; orders: number; spent: number }>(sql`
    select u.id, u.name, u.email, u.phone, u.city, u.status, u.created_at,
           count(o.id) filter (where o.status <> 'cancelled')::int as orders,
           coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as spent
    from users u left join orders o on o.customer_id = u.id
    where u.role = 'customer' ${q ? sql`and (u.name ilike ${like} or u.email ilike ${like} or u.phone ilike ${like})` : sql``}
    group by u.id order by u.created_at desc
  `);
  return (
    <>
      <PageHead title="Customers" sub={`${res.rows.length} customer accounts`} action={
        <form className="w-72" role="search"><label className="sr-only" htmlFor="cq">Search customers</label><input id="cq" name="q" defaultValue={q} className="input" placeholder="Search name, email or phone" /></form>
      } />
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead className="border-b border-line bg-cream/50 text-[13px] text-stone">
            <tr><th className="px-4 py-3 font-medium">Customer</th><th className="px-4 py-3 font-medium">City</th><th className="px-4 py-3 text-right font-medium">Orders</th><th className="px-4 py-3 text-right font-medium">Spent</th><th className="px-4 py-3 font-medium">Joined</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {res.rows.map(u => (
              <tr key={u.id}>
                <td className="px-4 py-3"><div className="font-semibold">{u.name}</div><div className="text-[13px] text-stone">{u.email}, {u.phone}</div></td>
                <td className="px-4 py-3">{u.city ?? "Not set"}</td>
                <td className="px-4 py-3 text-right num">{u.orders}</td>
                <td className="px-4 py-3 text-right num">{pkr(u.spent)}</td>
                <td className="px-4 py-3 num">{formatPKT(u.created_at, { dateStyle: "medium" })}</td>
                <td className="px-4 py-3"><span className={`badge ${u.status === "active" ? "bg-cream text-ink" : "bg-danger/10 text-danger"}`}>{u.status === "active" ? "Active" : "Suspended"}</span></td>
                <td className="px-4 py-3 text-right"><UserStatusButton id={u.id} name={u.name} status={u.status} /></td>
              </tr>
            ))}
            {!res.rows.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-stone">No customers match “{q}”.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
