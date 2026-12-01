"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useLiveCart, totalsFor } from "./cart-view";
import { useToast } from "./providers";
import { Photo, Spinner } from "./ui";
import { placeOrder } from "@/app/actions/customer";
import { pkr } from "@/lib/format";
import type { Campaign } from "@/lib/queries";

type Pickup = Record<number, { address: string; window: string }>;

export function CheckoutForm({ campaign, defaults, pickup }: { campaign: Campaign; defaults: { name: string; phone: string }; pickup: Pickup }) {
  const { cart, checking, okLines, badLines } = useLiveCart();
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", holder: "" });
  const errRef = useRef<HTMLDivElement>(null);
  const t = totalsFor(okLines, campaign);
  const bakeryIds = [...new Set(okLines.map(l => l.bakeryId))];
  const placed = useRef(false);

  useEffect(() => { if (error) errRef.current?.focus(); }, [error]);

  if (!cart.ready) return <div className="skeleton h-96" aria-busy="true" />;
  if (!okLines.length && !placed.current) {
    return (
      <div className="rounded-[28px] bg-cream px-6 py-16 text-center">
        <h2 className="display text-3xl">Nothing to check out</h2>
        <p className="mt-3 text-stone">{badLines.length ? "The items in your cart have expired or sold out." : "Your cart is empty."}</p>
        <Link href="/browse" className="btn-dark mt-6">Browse deals</Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    start(async () => {
      const res = await placeOrder({
        lines: okLines.map(l => ({ productId: l.productId, qty: l.qty })),
        name: String(fd.get("name") ?? ""), phone: String(fd.get("phone") ?? ""), note: String(fd.get("note") ?? ""),
        payment, card: payment === "card" ? card : undefined,
      });
      if (res.ok) {
        placed.current = true;
        cart.clear(okLines.map(l => l.productId));
        router.replace(`/orders/confirmation?codes=${res.codes.join(",")}`);
        return;
      }
      if (res.problems) {
        for (const p of res.problems) p.available > 0 ? cart.setQty(p.productId, p.available) : cart.remove(p.productId);
        toast({ message: "Your cart was updated to match what's left.", tone: "error" });
      }
      setError({ message: res.error, field: res.field });
    });
  };

  const fieldErr = (f: string) => (error?.field === f ? error.message : null);

  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-[1fr_400px]">
      <div className="space-y-10">
        {error && (
          <div ref={errRef} tabIndex={-1} role="alert" className="rounded-2xl border border-danger/40 bg-danger/5 px-5 py-4 text-[15px] text-danger">{error.message}</div>
        )}

        <section aria-labelledby="who">
          <h2 id="who" className="display text-2xl">Who’s collecting?</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="name">Name for pickup</label>
              <input id="name" name="name" className="input" defaultValue={defaults.name} autoComplete="name" required aria-invalid={!!fieldErr("name")} />
              {fieldErr("name") && <p className="field-error">{fieldErr("name")}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="phone">Mobile number</label>
              <input id="phone" name="phone" className="input" defaultValue={defaults.phone} autoComplete="tel" inputMode="tel" placeholder="0300-1234567" required aria-invalid={!!fieldErr("phone")} />
              {fieldErr("phone") ? <p className="field-error">{fieldErr("phone")}</p> : <p className="mt-1 text-[13px] text-stone">The bakery will call this number if needed.</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="note">Note for the bakery <span className="font-normal text-stone">(optional)</span></label>
              <textarea id="note" name="note" className="input" maxLength={300} placeholder="e.g. I’ll arrive around 9 pm" />
            </div>
          </div>
        </section>

        <section aria-labelledby="pay">
          <h2 id="pay" className="display text-2xl">Payment</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-labelledby="pay">
            {([["cash", "Cash on pickup", "Pay at the counter when you collect."], ["card", "Pay online", "Simulated card payment. No money moves."]] as const).map(([v, title, sub]) => (
              <label key={v} className={`cursor-pointer rounded-2xl border p-4 transition-colors ${payment === v ? "border-ink bg-cream/60" : "border-line hover:border-stone"}`}>
                <input type="radio" name="payment" value={v} checked={payment === v} onChange={() => setPayment(v)} className="sr-only" />
                <span className="flex items-center gap-3">
                  <span aria-hidden className={`grid size-5 place-items-center rounded-full border ${payment === v ? "border-ink" : "border-stone/50"}`}>
                    {payment === v && <span className="size-2.5 rounded-full bg-ink" />}
                  </span>
                  <span className="font-semibold">{title}</span>
                </span>
                <span className="mt-1 block pl-8 text-[14px] text-stone">{sub}</span>
              </label>
            ))}
          </div>

          {payment === "card" && (
            <div className="mt-5 rounded-2xl border border-line p-5 animate-rise">
              <p className="mb-4 rounded-xl bg-cream px-4 py-3 text-[14px]">
                <strong>Simulated payment.</strong> Use test card <span className="num font-semibold">4242 4242 4242 4242</span> with any future expiry and CVC. Card <span className="num">4000 0000 0000 0002</span> is always declined.
              </p>
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
                <div className="sm:col-span-3">
                  <label className="field-label" htmlFor="card-holder">Name on card</label>
                  <input id="card-holder" className="input" value={card.holder} onChange={e => setCard(c => ({ ...c, holder: e.target.value }))} autoComplete="cc-name" aria-invalid={!!fieldErr("card-holder")} />
                  {fieldErr("card-holder") && <p className="field-error">{fieldErr("card-holder")}</p>}
                </div>
                <div>
                  <label className="field-label" htmlFor="card-number">Card number</label>
                  <input id="card-number" className="input num" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card.number}
                    onChange={e => setCard(c => ({ ...c, number: e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ") }))} aria-invalid={!!fieldErr("card-number")} />
                  {fieldErr("card-number") && <p className="field-error">{fieldErr("card-number")}</p>}
                </div>
                <div>
                  <label className="field-label" htmlFor="card-expiry">Expiry</label>
                  <input id="card-expiry" className="input num" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={card.expiry}
                    onChange={e => { const d = e.target.value.replace(/\D/g, "").slice(0, 4); setCard(c => ({ ...c, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })); }} aria-invalid={!!fieldErr("card-expiry")} />
                  {fieldErr("card-expiry") && <p className="field-error">{fieldErr("card-expiry")}</p>}
                </div>
                <div>
                  <label className="field-label" htmlFor="card-cvc">CVC</label>
                  <input id="card-cvc" className="input num" inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={card.cvc}
                    onChange={e => setCard(c => ({ ...c, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) }))} aria-invalid={!!fieldErr("card-cvc")} />
                  {fieldErr("card-cvc") && <p className="field-error">{fieldErr("card-cvc")}</p>}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 self-start">
        <div className="panel p-6">
          <h2 className="display text-2xl">Your pickups</h2>
          <div className="mt-4 space-y-5">
            {bakeryIds.map(id => {
              const lines = okLines.filter(l => l.bakeryId === id);
              return (
                <div key={id} className="border-b border-line pb-5 last:border-0 last:pb-0">
                  <div className="font-semibold">{lines[0].bakeryName}</div>
                  {pickup[id] && <div className="text-[13px] text-stone">{pickup[id].address}. Pickup {pickup[id].window}</div>}
                  <ul className="mt-3 space-y-2.5">
                    {lines.map(l => (
                      <li key={l.productId} className="flex items-center gap-3 text-[14px]">
                        <Photo src={l.imageUrl} alt="" w={120} className="size-11 shrink-0 rounded-lg" />
                        <span className="flex-1 leading-snug">{l.qty} × {l.name}</span>
                        <span className="num font-medium">{pkr(l.unitPrice * l.qty)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[15px] num">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{pkr(t.subtotal)}</dd></div>
            {t.campaignOff > 0 && <div className="flex justify-between text-gold"><dt>{campaign.percent}% platform offer</dt><dd>−{pkr(t.campaignOff)}</dd></div>}
            <div className="flex justify-between pt-1 text-lg font-bold"><dt>{payment === "card" ? "Pay now" : "Pay at pickup"}</dt><dd>{pkr(t.total)}</dd></div>
            <div className="flex justify-between text-[14px] text-ok"><dt>You save</dt><dd>{pkr(t.savings)}</dd></div>
          </dl>
          <button type="submit" className="btn-dark mt-6 w-full" disabled={pending || checking}>
            {pending ? <><Spinner /> Placing order…</> : payment === "card" ? `Pay ${pkr(t.total)} and reserve` : "Reserve for pickup"}
          </button>
          <p className="mt-3 text-center text-[13px] text-stone">Stock is held as soon as you reserve. You can cancel while the bakery hasn’t confirmed.</p>
        </div>
      </aside>
    </form>
  );
}
