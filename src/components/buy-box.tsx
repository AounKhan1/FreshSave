"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, useToast } from "./providers";
import { Countdown, useMsLeft } from "./ui";
import type { CardProduct } from "./product-card";
import { pkr } from "@/lib/format";

export function BuyBox({ product: p, unavailable, bestBefore }: { product: CardProduct; unavailable: string | null; bestBefore: string }) {
  const cart = useCart();
  const toast = useToast();
  const router = useRouter();
  const ms = useMsLeft(p.expiresAt);
  const expiredNow = ms != null && ms <= 0;
  const inCart = cart.lines.find(l => l.productId === p.id)?.qty ?? 0;
  const max = Math.max(0, p.quantity - inCart);
  const [qty, setQty] = useState(1);
  const blocked = unavailable ?? (expiredNow ? "This bake just passed its expiry time and can no longer be ordered." : null);

  const add = (go: boolean) => {
    const ok = cart.add({
      productId: p.id, name: p.name, imageUrl: p.imageUrl, bakeryId: p.bakeryId, bakeryName: p.bakeryName, bakerySlug: p.bakerySlug,
      unitPrice: p.discountPrice, originalPrice: p.originalPrice, maxQty: p.quantity, expiresAt: p.expiresAt,
    }, qty);
    if (!ok) { toast({ message: `You already have all ${p.quantity} in your cart`, tone: "error" }); return; }
    setQty(1);
    if (go) router.push("/cart");
    else toast({ message: `${qty} × ${p.name} added`, tone: "success", action: { label: "View cart", href: "/cart" } });
  };

  return (
    <div className="mt-6">
      <div className={`flex items-center justify-between rounded-2xl px-5 py-4 ${blocked ? "bg-cream" : "bg-ink text-paper"}`}>
        <div>
          <div className={`text-[13px] ${blocked ? "text-stone" : "text-paper/60"}`}>Best before {bestBefore}</div>
          <div className="mt-0.5 text-2xl font-semibold"><Countdown to={p.expiresAt} variant="clock" /></div>
        </div>
        <div className="text-right">
          <div className={`text-[13px] ${blocked ? "text-stone" : "text-paper/60"}`}>Available</div>
          <div className="mt-0.5 text-2xl font-semibold num">{blocked ? 0 : p.quantity}</div>
        </div>
      </div>

      {blocked ? (
        <p role="status" className="mt-4 rounded-2xl border border-line px-5 py-4 text-[15px]">{blocked}</p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="inline-flex h-12 items-center rounded-full border border-line" role="group" aria-label="Quantity">
            <button className="grid size-12 place-items-center text-xl disabled:opacity-30" onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
            <span className="w-8 text-center font-semibold num" aria-live="polite">{qty}</span>
            <button className="grid size-12 place-items-center text-xl disabled:opacity-30" onClick={() => setQty(q => Math.min(max, q + 1))} disabled={qty >= max} aria-label="Increase quantity">+</button>
          </div>
          <button className="btn-dark h-12 flex-1" onClick={() => add(false)} disabled={max === 0}>
            {max === 0 ? "All in your cart" : `Add to cart, ${pkr(p.discountPrice * qty)}`}
          </button>
          <button className="btn-light h-12" onClick={() => add(true)} disabled={max === 0}>Reserve now</button>
          {inCart > 0 && <p className="w-full text-[14px] text-stone">{inCart} already in your cart.</p>}
        </div>
      )}
    </div>
  );
}
