import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { customerOrders } from "@/lib/order-queries";
import { CustomerOrderCard } from "@/components/order-card";
import { pkr } from "@/lib/format";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireRole("customer", "/orders");
  const list = await customerOrders(user.id);
  const active = list.filter(r => ["pending", "confirmed", "ready"].includes(r.o.status));
  const past = list.filter(r => !["pending", "confirmed", "ready"].includes(r.o.status));
  const saved = list.filter(r => r.o.status !== "cancelled").reduce((s, r) => s + r.o.originalTotal - r.o.total, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:px-8">
      <h1 className="display text-4xl md:text-5xl">My orders</h1>
      {list.length > 0 && <p className="mt-2 text-[15px] text-stone num">You’ve saved {pkr(saved)} with FreshSave so far.</p>}
      {!list.length && (
        <div className="mt-8 rounded-[28px] bg-cream px-6 py-16 text-center">
          <h2 className="display text-3xl">No orders yet</h2>
          <p className="mt-3 text-stone">Reserve something from tonight’s surplus and it will show up here.</p>
          <Link href="/browse" className="btn-dark mt-6">Browse deals</Link>
        </div>
      )}
      {active.length > 0 && (
        <section className="mt-10" aria-labelledby="active">
          <h2 id="active" className="text-[15px] font-semibold">To collect</h2>
          <div className="mt-4 space-y-5">{active.map(r => <CustomerOrderCard key={r.o.id} r={r} />)}</div>
        </section>
      )}
      {past.length > 0 && (
        <section className="mt-12" aria-labelledby="past">
          <h2 id="past" className="text-[15px] font-semibold">Past orders</h2>
          <div className="mt-4 space-y-5">{past.map(r => <CustomerOrderCard key={r.o.id} r={r} />)}</div>
        </section>
      )}
    </div>
  );
}
