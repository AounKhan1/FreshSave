"use client";

import Link from "next/link";
import { useState } from "react";
import { Countdown, useMsLeft } from "./ui";
import { ProductCard, type CardProduct } from "./product-card";
import { pkr } from "@/lib/format";

type BoardRow = { id: number; name: string; bakeryName: string; bakeryArea: string; discountPrice: number; originalPrice: number; expiresAt: string; quantity: number };

function BoardLine({ r, i }: { r: BoardRow; i: number }) {
  const ms = useMsLeft(r.expiresAt);
  if (ms != null && ms <= 0) return null;
  const soon = ms != null && ms < 2 * 3600_000;
  return (
    <li style={{ animationDelay: `${120 + i * 70}ms` }} className="animate-rise">
      <Link href={`/products/${r.id}`} className="grid grid-cols-[5.5rem_1fr_auto] items-baseline gap-x-4 py-3 border-b border-paper/12 hover:bg-paper/[.04] -mx-2 px-2 rounded-lg">
        <span className={`num text-[17px] font-semibold ${soon ? "text-gold" : "text-paper"}`}><Countdown to={r.expiresAt} variant="clock" /></span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] text-paper">{r.name}</span>
          <span className="block truncate text-[13px] text-paper/55">{r.bakeryName}, {r.bakeryArea}</span>
        </span>
        <span className="text-right num">
          <span className="block text-[15px] font-semibold text-paper">{pkr(r.discountPrice)}</span>
          <s className="block text-[12px] text-paper/45">{pkr(r.originalPrice)}</s>
        </span>
      </Link>
    </li>
  );
}

export function DepartureBoard({ rows }: { rows: BoardRow[] }) {
  return (
    <section aria-labelledby="board-title" className="relative overflow-hidden rounded-[28px] bg-ink p-5 md:p-7 text-paper">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="board-title" className="display text-[28px] leading-none">Leaving the counter</h2>
        <span className="flex items-center gap-2 text-[13px] text-paper/60"><span className="size-1.5 rounded-full bg-gold animate-pulse-soft" aria-hidden />Live</span>
      </div>
      <div className="mt-4 grid grid-cols-[5.5rem_1fr_auto] gap-x-4 text-[12px] text-paper/45 border-b border-paper/20 pb-2">
        <span>Time left</span><span>Bake</span><span className="text-right">Price</span>
      </div>
      {rows.length ? (
        <ol>{rows.map((r, i) => <BoardLine key={r.id} r={r} i={i} />)}</ol>
      ) : (
        <p className="py-10 text-paper/70">The counter is clear for now. Bakeries usually list their surplus from 4 pm.</p>
      )}
      <Link href="/browse?sort=expiry" className="mt-5 inline-flex text-[15px] font-semibold text-gold-soft underline underline-offset-4 hover:text-paper">See everything expiring soon</Link>
    </section>
  );
}

export function WindowTabs({ groups, favIds, signedIn }: { groups: { key: string; label: string; items: CardProduct[]; total: number }[]; favIds: number[]; signedIn: boolean }) {
  const [active, setActive] = useState(groups.find(g => g.items.length)?.key ?? groups[0].key);
  const g = groups.find(x => x.key === active)!;
  return (
    <div>
      <div role="tablist" aria-label="Expiry window" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {groups.map(x => (
          <button key={x.key} role="tab" id={`tab-${x.key}`} aria-controls={`panel-${x.key}`} aria-selected={x.key === active} data-active={x.key === active}
            onClick={() => setActive(x.key)} className="chip">
            {x.label} <span className="num opacity-60">{x.total}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${g.key}`} aria-labelledby={`tab-${g.key}`} className="mt-6">
        {g.items.length ? (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {g.items.map(p => <ProductCard key={p.id} p={p} fav={favIds.includes(p.id)} signedIn={signedIn} />)}
            </div>
            {g.total > g.items.length && (
              <Link href={`/browse?window=${g.key}`} className="btn-light mt-8">See all {g.total} {g.label.toLowerCase()}</Link>
            )}
          </>
        ) : (
          <p className="rounded-2xl bg-cream px-6 py-10 text-center text-stone">Nothing in this window right now. Check the other tabs, or come back after 4 pm when bakeries list their surplus.</p>
        )}
      </div>
    </div>
  );
}
