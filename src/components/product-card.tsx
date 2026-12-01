"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Countdown, Photo, useMsLeft } from "./ui";
import { useCart, useToast } from "./providers";
import { discountPct, pkr } from "@/lib/format";
import { toggleFavourite } from "@/app/actions/customer";

export type CardProduct = {
  id: number; name: string; imageUrl: string | null; originalPrice: number; discountPrice: number; quantity: number;
  expiresAt: string; bakeryId: number; bakeryName: string; bakerySlug: string; bakeryArea: string; bakeryCity: string; categoryName: string;
};

export function ProductCard({ p, fav = false, signedIn = false, priority = false }: { p: CardProduct; fav?: boolean; signedIn?: boolean; priority?: boolean }) {
  const cart = useCart();
  const toast = useToast();
  const ms = useMsLeft(p.expiresAt);
  const expired = ms != null && ms <= 0;
  const urgent = ms != null && ms < 3 * 3600_000;
  const pct = discountPct(p.originalPrice, p.discountPrice);

  const add = () => {
    const ok = cart.add({
      productId: p.id, name: p.name, imageUrl: p.imageUrl, bakeryId: p.bakeryId, bakeryName: p.bakeryName, bakerySlug: p.bakerySlug,
      unitPrice: p.discountPrice, originalPrice: p.originalPrice, maxQty: p.quantity, expiresAt: p.expiresAt,
    });
    toast(ok ? { message: `${p.name} added`, tone: "success", action: { label: "View cart", href: "/cart" } } : { message: `Only ${p.quantity} available`, tone: "error" });
  };

  return (
    <article className={`group relative flex flex-col ${expired ? "opacity-50" : ""}`}>
      <Link href={`/products/${p.id}`} className="relative block overflow-hidden rounded-2xl bg-cream aspect-[4/5]">
        <Photo src={p.imageUrl} alt={p.name} w={560} priority={priority} className="absolute inset-0 size-full transition-transform duration-700 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/85 backdrop-blur px-2.5 py-1 text-[13px] font-semibold text-paper">
          <span aria-hidden className={`size-1.5 rounded-full ${urgent ? "bg-gold animate-pulse-soft" : "bg-paper/70"}`} />
          {expired ? "Expired" : <Countdown to={p.expiresAt} />}
        </span>
        <span className="absolute right-3 bottom-3 display text-[28px] leading-none text-paper drop-shadow-[0_1px_8px_rgba(0,0,0,.45)] num">−{pct}%</span>
      </Link>
      <FavButton productId={p.id} initial={fav} signedIn={signedIn} className="absolute right-2.5 top-2.5" />

      <div className="mt-3 flex-1">
        <Link href={`/bakeries/${p.bakerySlug}`} className="text-[13px] text-stone hover:text-ink">{p.bakeryName}, {p.bakeryArea}</Link>
        <h3 className="mt-0.5 text-[15px] font-semibold leading-snug">
          <Link href={`/products/${p.id}`} className="hover:underline underline-offset-4">{p.name}</Link>
        </h3>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="num">
          <div className="text-lg font-bold leading-none">{pkr(p.discountPrice)}</div>
          <div className="mt-1 flex gap-2 text-[13px] text-stone"><s>{pkr(p.originalPrice)}</s><span>{p.quantity} left</span></div>
        </div>
        <button onClick={add} disabled={expired} aria-label={`Add ${p.name} to cart`}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-paper text-xl transition-transform hover:scale-105 active:scale-95 disabled:opacity-30">
          +
        </button>
      </div>
    </article>
  );
}

export function FavButton({ productId, initial, signedIn, className = "" }: { productId: number; initial: boolean; signedIn: boolean; className?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const onClick = () => {
    if (!signedIn) { router.push(`/login?next=${encodeURIComponent(location.pathname)}`); return; }
    start(async () => {
      const r = await toggleFavourite(productId);
      if (r.error) toast({ message: r.error, tone: "error" });
      else toast({ message: r.favourite ? "Saved to favourites" : "Removed from favourites", tone: "default" });
      router.refresh();
    });
  };
  return (
    <button onClick={onClick} disabled={pending} aria-pressed={initial} aria-label={initial ? "Remove from favourites" : "Save to favourites"}
      className={`grid size-9 place-items-center rounded-full bg-paper/90 backdrop-blur transition hover:bg-paper ${className}`}>
      <svg viewBox="0 0 24 24" className={`size-[18px] ${initial ? "fill-ink" : "fill-none"} stroke-ink`} strokeWidth={1.8} aria-hidden>
        <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
      </svg>
    </button>
  );
}

export function ProductGrid({ items, favIds, signedIn }: { items: CardProduct[]; favIds: number[]; signedIn: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p, i) => <ProductCard key={p.id} p={p} fav={favIds.includes(p.id)} signedIn={signedIn} priority={i < 4} />)}
    </div>
  );
}
