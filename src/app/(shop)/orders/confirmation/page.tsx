import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { customerOrders } from "@/lib/order-queries";
import { CustomerOrderCard } from "@/components/order-card";
import { pkr } from "@/lib/format";

export const metadata: Metadata = { title: "Order reserved" };
export const dynamic = "force-dynamic";

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ codes?: string }> }) {
  const user = await requireRole("customer", "/orders");
  const codes = ((await searchParams).codes ?? "").split(",").filter(c => /^FS-[A-Z0-9]{4,10}$/.test(c)).slice(0, 10);
  if (!codes.length) redirect("/orders");
  const list = await customerOrders(user.id, codes);
  if (!list.length) redirect("/orders");
  const saved = list.reduce((s, r) => s + r.o.originalTotal - r.o.total, 0);
  const paidOnline = list[0].o.paymentMethod === "card";

  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 md:px-8">
      <div className="animate-rise">
        <p className="text-[15px] font-semibold text-gold">{list.length > 1 ? `${list.length} pickups reserved` : "Reserved"}</p>
        <h1 className="display mt-2 text-4xl leading-tight md:text-6xl">Thank you. It’s set aside for you.</h1>
        <p className="mt-4 max-w-2xl text-[17px] text-stone">
          Show {list.length > 1 ? "each order number at its bakery" : "your order number at the counter"} before the pickup window closes.
          {paidOnline ? " Your simulated card payment went through." : " Pay in cash when you collect."} You saved <span className="num font-semibold text-ink">{pkr(saved)}</span>.
        </p>
      </div>
      <div className="mt-10 space-y-5">{list.map(r => <CustomerOrderCard key={r.o.id} r={r} highlight />)}</div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/orders" className="btn-dark">View all orders</Link>
        <Link href="/browse" className="btn-light">Keep browsing</Link>
      </div>
    </div>
  );
}
