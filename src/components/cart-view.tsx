"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "./providers";
import { Countdown, Photo } from "./ui";
import { checkCart, type LiveInfo } from "@/app/actions/customer";
import { pkr } from "@/lib/format";
import type { Campaign } from "@/lib/queries";

export function useLiveCart() {
  const cart = useCart();
  const [live, setLive] = useState<Record<number, LiveInfo>>({});
  const [checking, setChecking] = useState(true);
  const ids = cart.lines.map(l => l.productId).join(",");

  useEffect(() => {
    if (!cart.ready) return;
    if (!ids) { setChecking(false); return; }
    let cancelled = false;
    setChecking(true);
    checkCart(ids.split(",").map(Number)).then(rows => {
      if (cancelled) return;
      setLive(Object.fromEntries(rows.map(r => [r.productId, r])));
      // sync price/stock/expiry into the stored cart so totals are honest
      const next = cart.lines.map(l => {
        const r = rows.find(x => x.productId === l.productId);
        return r && r.ok ? { ...l, unitPrice: r.price, originalPrice: r.originalPrice, maxQty: r.available, expiresAt: r.expiresAt, qty: Math.min(l.qty, r.available) } : l;
      });
      if (JSON.stringify(next) !== JSON.stringify(cart.lines)) cart.replace(next);
      setChecking(false);
    }).catch(() => setChecking(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready, ids]);

  const okLines = cart.lines.filter(l => !live[l.productId] || live[l.productId].ok);
  const badLines = cart.lines.filter(l => live[l.productId] && !live[l.productId].ok);
  return { cart, live, checking, okLines, badLines };
}

export function totalsFor(lines: { unitPrice: number; originalPrice: number; qty: number }[], campaign: Campaign) {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const original = lines.reduce((s, l) => s + l.originalPrice * l.qty, 0);
  const campaignOff = campaign.enabled && subtotal >= campaign.minOrder ? Math.round((subtotal * campaign.percent) / 100) : 0;
  return { subtotal, original, campaignOff, total: subtotal - campaignOff, savings: original - subtotal + campaignOff };
}

export function CartView({ campaign, signedInAs }: { campaign: Campaign; signedInAs: "customer" | "other" | null }) {
  const { cart, live, checking, okLines, badLines } = useLiveCart();
  const groups = useMemo(() => {
    const m = new Map<number, typeof okLines>();
    for (const l of okLines) m.set(l.bakeryId, [...(m.get(l.bakeryId) ?? []), l]);
    return [...m.values()];
  }, [okLines]);
  const t = totalsFor(okLines, campaign);

  if (!cart.ready) return <div className="skeleton h-64" aria-busy="true" />;

  if (!cart.lines.length) {
    return (
      <div className="rounded-[28px] bg-cream px-6 py-20 text-center">
        <h2 className="display text-3xl md:text-4xl">Your cart is empty</h2>
        <p className="mx-auto mt-3 max-w-md text-stone">The best deals go quickly in the evening. Start with what’s expiring tonight.</p>
        <Link href="/browse?window=tonight" className="btn-dark mt-6">Shop expiring tonight</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        {badLines.length > 0 && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/5 p-5">
            <h2 className="font-semibold">Some items can’t be ordered any more</h2>
            <ul className="mt-3 space-y-2">
              {badLines.map(l => (
                <li key={l.productId} className="flex items-center justify-between gap-4 text-[15px]">
                  <span><span className="font-medium">{l.name}</span> <span className="text-stone">({live[l.productId].reason})</span></span>
                  <button className="text-[14px] font-semibold underline underline-offset-4" onClick={() => cart.remove(l.productId)}>Remove</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {groups.map(lines => (
          <section key={lines[0].bakeryId} className="panel overflow-hidden" aria-label={`Items from ${lines[0].bakeryName}`}>
            <header className="flex items-center justify-between gap-4 border-b border-line bg-cream/60 px-5 py-3.5">
              <Link href={`/bakeries/${lines[0].bakerySlug}`} className="display text-xl hover:underline underline-offset-4">{lines[0].bakeryName}</Link>
              <span className="text-[13px] text-stone">Separate pickup</span>
            </header>
            <ul className="divide-y divide-line">
              {lines.map(l => (
                <li key={l.productId} className="flex gap-4 p-5">
                  <Link href={`/products/${l.productId}`} className="size-20 shrink-0 overflow-hidden rounded-xl bg-cream md:size-24">
                    <Photo src={l.imageUrl} alt={l.name} w={240} className="size-full" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/products/${l.productId}`} className="font-semibold leading-snug hover:underline underline-offset-4">{l.name}</Link>
                      <span className="shrink-0 font-semibold num">{pkr(l.unitPrice * l.qty)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-stone num">
                      <span>{pkr(l.unitPrice)} each</span>
                      <s>{pkr(l.originalPrice)}</s>
                      <span>Expires in <Countdown to={l.expiresAt} /></span>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex h-9 items-center rounded-full border border-line" role="group" aria-label={`Quantity of ${l.name}`}>
                        <button className="grid size-9 place-items-center disabled:opacity-30" onClick={() => cart.setQty(l.productId, l.qty - 1)} aria-label="Decrease">−</button>
                        <span className="w-7 text-center text-sm font-semibold num">{l.qty}</span>
                        <button className="grid size-9 place-items-center disabled:opacity-30" onClick={() => cart.setQty(l.productId, l.qty + 1)} disabled={l.qty >= l.maxQty} aria-label="Increase">+</button>
                      </div>
                      <button className="text-[14px] text-stone underline underline-offset-4 hover:text-ink" onClick={() => cart.remove(l.productId)}>Remove</button>
                    </div>
                    {l.qty >= l.maxQty && <p className="mt-2 text-[13px] text-gold">That’s the last {l.maxQty === 1 ? "one" : l.maxQty}.</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <aside className="lg:sticky lg:top-24 self-start">
        <div className="panel p-6">
          <h2 className="display text-2xl">Summary</h2>
          <dl className="mt-5 space-y-2.5 text-[15px] num">
            <div className="flex justify-between"><dt className="text-stone">Full price</dt><dd><s>{pkr(t.original)}</s></dd></div>
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{pkr(t.subtotal)}</dd></div>
            {campaign.enabled && (
              t.campaignOff > 0
                ? <div className="flex justify-between text-gold"><dt>{campaign.percent}% platform offer</dt><dd>−{pkr(t.campaignOff)}</dd></div>
                : <div className="text-[13px] text-stone">Add {pkr(campaign.minOrder - t.subtotal)} more for an extra {campaign.percent}% off.</div>
            )}
            <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd>{pkr(t.total)}</dd></div>
            <div className="flex justify-between text-[14px] text-ok"><dt>You save</dt><dd>{pkr(t.savings)}</dd></div>
          </dl>
          {signedInAs === "other" ? (
            <p className="mt-6 rounded-xl bg-cream p-4 text-[14px]">You’re signed in with a bakery or admin account. Sign in as a customer to place orders.</p>
          ) : (
            <Link href={okLines.length ? "/checkout" : "#"} aria-disabled={!okLines.length || checking}
              className={`btn-dark mt-6 w-full ${!okLines.length || checking ? "pointer-events-none opacity-40" : ""}`}>
              {checking ? "Checking stock…" : signedInAs ? "Continue to checkout" : "Sign in to check out"}
            </Link>
          )}
          <p className="mt-3 text-center text-[13px] text-stone">Pickup only. Pay cash at the counter or online.</p>
        </div>
      </aside>
    </div>
  );
}
