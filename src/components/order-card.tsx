import Link from "next/link";
import type { OrderWithItems } from "@/lib/order-queries";
import { formatPKT } from "@/lib/time";
import { pkr } from "@/lib/format";
import { Photo } from "./ui";
import { CancelOrderButton, StatusTrack } from "./order-bits";

export function CustomerOrderCard({ r, highlight = false }: { r: OrderWithItems; highlight?: boolean }) {
  const o = r.o;
  return (
    <article className={`panel overflow-hidden ${highlight ? "border-ink" : ""}`}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5">
        <div>
          <div className="text-[13px] text-stone">Order number</div>
          <div className="display text-3xl leading-none num">{o.code}</div>
          <div className="mt-2 text-[14px] text-stone">Placed {formatPKT(o.createdAt)}</div>
        </div>
        <div className="w-full sm:w-72"><StatusTrack status={o.status} /></div>
      </header>
      <div className="grid gap-6 p-5 md:grid-cols-[1fr_280px]">
        <ul className="space-y-3">
          {r.items.map(i => (
            <li key={i.id} className="flex items-center gap-3">
              <Photo src={i.imageUrl} alt="" w={120} className="size-12 shrink-0 rounded-lg" />
              <span className="flex-1 text-[15px]">{i.quantity} × {i.productId ? <Link href={`/products/${i.productId}`} className="hover:underline underline-offset-4">{i.name}</Link> : i.name}</span>
              <span className="num text-[15px]">{pkr(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-2xl bg-cream p-4 text-[14px]">
          <Link href={`/bakeries/${r.bakerySlug}`} className="font-semibold hover:underline underline-offset-4">{r.bakeryName}</Link>
          <p className="mt-1">{r.bakeryAddress}</p>
          <p className="mt-1 num">Pickup {r.pickupStart}–{r.pickupEnd} PKT</p>
          <dl className="mt-3 space-y-1 border-t border-cream-deep pt-3 num">
            {o.platformDiscount > 0 && <div className="flex justify-between text-gold"><dt>Platform offer</dt><dd>−{pkr(o.platformDiscount)}</dd></div>}
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{pkr(o.total)}</dd></div>
            <div className="flex justify-between text-stone">
              <dt>{o.paymentMethod === "cash" ? "Cash on pickup" : "Paid online (simulated)"}</dt>
              <dd>{o.paymentStatus === "paid" ? "Paid" : o.paymentStatus === "refunded" ? "Refunded" : "Due at pickup"}</dd>
            </div>
          </dl>
        </div>
      </div>
      {(o.status === "pending" || o.cancelReason) && (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-[14px]">
          {o.status === "pending" ? <><span className="text-stone">Waiting for {r.bakeryName} to confirm.</span><CancelOrderButton orderId={o.id} code={o.code} /></> : <span className="text-stone">{o.cancelReason}</span>}
        </footer>
      )}
    </article>
  );
}
