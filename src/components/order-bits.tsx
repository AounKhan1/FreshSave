"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useConfirm, useToast } from "./providers";
import { Spinner } from "./ui";
import { cancelOrder } from "@/app/actions/customer";

const STEPS = ["pending", "confirmed", "ready", "completed"] as const;
const STEP_LABEL: Record<string, string> = { pending: "Reserved", confirmed: "Confirmed", ready: "Ready", completed: "Collected" };

export function StatusTrack({ status }: { status: string }) {
  if (status === "cancelled") return <span className="badge bg-danger/10 text-danger">Cancelled</span>;
  const idx = STEPS.indexOf(status as (typeof STEPS)[number]);
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label={`Order status: ${STEP_LABEL[status]}`}>
      {STEPS.map((s, i) => (
        <li key={s} className="min-w-0">
          <div className={`h-1 rounded-full ${i <= idx ? "bg-ink" : "bg-line"}`} />
          <div className={`mt-1.5 truncate text-[12px] ${i <= idx ? "font-semibold text-ink" : "text-stone"}`} aria-current={i === idx ? "step" : undefined}>{STEP_LABEL[s]}</div>
        </li>
      ))}
    </ol>
  );
}

export function CancelOrderButton({ orderId, code }: { orderId: number; code: string }) {
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button className="btn-light btn-sm" disabled={pending} onClick={async () => {
      const ok = await confirm({ title: `Cancel order ${code}?`, body: "The items go back on sale for other customers. Online payments are refunded (simulated).", confirmLabel: "Cancel order", tone: "danger" });
      if (!ok) return;
      start(async () => {
        const r = await cancelOrder(orderId);
        toast(r.error ? { message: r.error, tone: "error" } : { message: `Order ${code} cancelled`, tone: "default" });
        router.refresh();
      });
    }}>
      {pending && <Spinner />} Cancel order
    </button>
  );
}
