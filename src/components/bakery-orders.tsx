"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { OrderWithItems } from "@/lib/order-queries";
import { bakeryCancelOrder, updateOrderStatus } from "@/app/actions/bakery";
import { useConfirm, useToast } from "./providers";
import { Spinner } from "./ui";
import { StatusTrack } from "./order-bits";
import { pkr } from "@/lib/format";
import { formatPKT } from "@/lib/time";

const NEXT: Record<string, { to: "confirmed" | "ready" | "completed"; label: string; done: string }> = {
  pending: { to: "confirmed", label: "Confirm order", done: "confirmed" },
  confirmed: { to: "ready", label: "Mark ready for pickup", done: "marked ready" },
  ready: { to: "completed", label: "Mark collected", done: "marked collected" },
};

export function BakeryOrderCard({ r }: { r: OrderWithItems }) {
  const o = r.o;
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const next = NEXT[o.status];

  const advance = () => start(async () => {
    const res = await updateOrderStatus(o.id, next.to);
    toast(res.error ? { message: res.error, tone: "error" } : { message: `Order ${o.code} ${next.done}`, tone: "success" });
    router.refresh();
  });

  const cancel = async () => {
    const ok = await confirm({ title: `Cancel order ${o.code}?`, body: "The items return to your live stock if they haven’t expired. The customer sees your reason.", confirmLabel: "Cancel order", tone: "danger" });
    if (!ok) return;
    start(async () => {
      const res = await bakeryCancelOrder(o.id, reason);
      toast(res.error ? { message: res.error, tone: "error" } : { message: `Order ${o.code} cancelled`, tone: "default" });
      setCancelling(false);
      router.refresh();
    });
  };

  return (
    <article className="panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="display text-2xl leading-none num">{o.code}</div>
          <div className="mt-1.5 text-[13px] text-stone">{formatPKT(o.createdAt)}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold num">{pkr(o.total)}</div>
          <div className={`text-[13px] ${o.paymentStatus === "paid" ? "text-ok" : "text-stone"}`}>
            {o.paymentMethod === "cash" ? (o.paymentStatus === "paid" ? "Cash received" : "Cash on pickup") : o.paymentStatus === "refunded" ? "Refunded (simulated)" : "Paid online (simulated)"}
          </div>
        </div>
      </div>
      <div className="mt-4"><StatusTrack status={o.status} /></div>
      <ul className="mt-4 space-y-1 text-[15px]">
        {r.items.map(i => <li key={i.id} className="flex justify-between gap-3"><span>{i.quantity} × {i.name}</span><span className="num text-stone">{pkr(i.unitPrice * i.quantity)}</span></li>)}
      </ul>
      <div className="mt-4 rounded-xl bg-cream px-4 py-3 text-[14px]">
        <div className="flex flex-wrap gap-x-3"><span className="font-semibold">{o.pickupName}</span><a href={`tel:${o.pickupPhone}`} className="underline underline-offset-4 num">{o.pickupPhone}</a></div>
        {o.note && <div className="mt-1 text-stone">“{o.note}”</div>}
        {o.cancelReason && <div className="mt-1 text-danger">{o.cancelReason}</div>}
      </div>
      {next && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn-dark btn-sm" onClick={advance} disabled={pending}>{pending && <Spinner />}{next.label}</button>
          {!cancelling ? (
            <button className="btn-ghost btn-sm" onClick={() => setCancelling(true)} disabled={pending}>Cancel</button>
          ) : (
            <div className="flex w-full flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor={`reason-${o.id}`}>Reason for cancelling</label>
              <input id={`reason-${o.id}`} className="input h-9 flex-1" placeholder="Reason, e.g. item damaged" value={reason} onChange={e => setReason(e.target.value)} maxLength={200} />
              <button className="btn-danger btn-sm" onClick={cancel} disabled={pending}>Cancel order</button>
              <button className="btn-ghost btn-sm" onClick={() => setCancelling(false)}>Back</button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
