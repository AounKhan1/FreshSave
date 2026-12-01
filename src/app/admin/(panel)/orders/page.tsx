import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { orders } from "@/db/schema";
import { getOrders } from "@/lib/order-queries";
import { ORDER_STATUS_LABEL, pkr } from "@/lib/format";
import { formatPKT } from "@/lib/time";
import { PageHead } from "@/components/dash-shell";
import { AdminCancel } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Orders" };
const STATUSES = ["all", "pending", "confirmed", "ready", "completed", "cancelled"] as const;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const active = STATUSES.find(s => s === status) ?? "all";
  const list = await getOrders(active === "all" ? undefined : eq(orders.status, active), 200);
  return (
    <>
      <PageHead title="Orders" sub="Every reservation across all bakeries." />
      <nav className="flex flex-wrap gap-2" aria-label="Status">
        {STATUSES.map(s => <Link key={s} href={`/admin/orders?status=${s}`} className="chip" aria-current={s === active ? "page" : undefined}>{s === "all" ? "All" : ORDER_STATUS_LABEL[s]}</Link>)}
      </nav>
      <div className="panel mt-6 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-[14px]">
          <thead className="border-b border-line bg-cream/50 text-[13px] text-stone">
            <tr><th className="px-4 py-3 font-medium">Order</th><th className="px-4 py-3 font-medium">Customer</th><th className="px-4 py-3 font-medium">Bakery</th><th className="px-4 py-3 font-medium">Items</th><th className="px-4 py-3 text-right font-medium">Total</th><th className="px-4 py-3 font-medium">Payment</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map(r => (
              <tr key={r.o.id}>
                <td className="px-4 py-3"><div className="font-semibold num">{r.o.code}</div><div className="text-[13px] text-stone num">{formatPKT(r.o.createdAt)}</div></td>
                <td className="px-4 py-3">{r.customerName}</td>
                <td className="px-4 py-3">{r.bakeryName}</td>
                <td className="px-4 py-3 text-[13px]">{r.items.map(i => `${i.quantity} × ${i.name}`).join(", ")}</td>
                <td className="px-4 py-3 text-right num">{pkr(r.o.total)}</td>
                <td className="px-4 py-3 text-[13px]">{r.o.paymentMethod === "cash" ? "Cash" : "Card (sim.)"}, {r.o.paymentStatus}</td>
                <td className="px-4 py-3"><span className={`badge ${r.o.status === "cancelled" ? "bg-danger/10 text-danger" : r.o.status === "completed" ? "bg-cream text-stone" : "bg-ink text-paper"}`}>{ORDER_STATUS_LABEL[r.o.status]}</span></td>
                <td className="px-4 py-3 text-right">{["pending", "confirmed", "ready"].includes(r.o.status) && <AdminCancel id={r.o.id} code={r.o.code} />}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-stone">No orders with this status.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
