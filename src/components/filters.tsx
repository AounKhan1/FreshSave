"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { WINDOWS } from "@/lib/time";

type Opt = { value: string; label: string; count?: number };

export function Filters({ bakeries, categories, cities }: { bakeries: Opt[]; categories: Opt[]; cities: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [minPrice, setMin] = useState(params.get("min") ?? "");
  const [maxPrice, setMax] = useState(params.get("max") ?? "");
  useEffect(() => { setMin(params.get("min") ?? ""); setMax(params.get("max") ?? ""); }, [params]);

  const listOf = (k: string) => (params.get(k) ?? "").split(",").filter(Boolean);
  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params.toString());
    mut(p);
    start(() => router.push(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false }));
  };
  const toggleList = (k: string, v: string) => push(p => {
    const cur = new Set(listOf(k));
    cur.has(v) ? cur.delete(v) : cur.add(v);
    cur.size ? p.set(k, [...cur].join(",")) : p.delete(k);
  });
  const setOne = (k: string, v: string | null) => push(p => (v ? p.set(k, v) : p.delete(k)));

  const activeCount = ["bakery", "category", "window", "min", "max", "discount", "city"].filter(k => params.get(k)).length;

  const body = (
    <div className="space-y-7">
      <Group title="Expiry window">
        <div className="flex flex-wrap gap-2">
          {WINDOWS.map(w => (
            <button key={w.key} className="chip" aria-pressed={params.get("window") === w.key}
              onClick={() => setOne("window", params.get("window") === w.key ? null : w.key)}>{w.label}</button>
          ))}
        </div>
      </Group>
      <Group title="Category">
        <CheckList opts={categories} selected={listOf("category")} onToggle={v => toggleList("category", v)} />
      </Group>
      <Group title="Bakery">
        <CheckList opts={bakeries} selected={listOf("bakery")} onToggle={v => toggleList("bakery", v)} />
      </Group>
      <Group title="City">
        <div className="flex flex-wrap gap-2">
          {cities.map(c => (
            <button key={c} className="chip" aria-pressed={params.get("city") === c} onClick={() => setOne("city", params.get("city") === c ? null : c)}>{c}</button>
          ))}
        </div>
      </Group>
      <Group title="Minimum discount">
        <div className="flex flex-wrap gap-2">
          {["30", "40", "50"].map(d => (
            <button key={d} className="chip" aria-pressed={params.get("discount") === d} onClick={() => setOne("discount", params.get("discount") === d ? null : d)}>{d}% or more</button>
          ))}
        </div>
      </Group>
      <Group title="Price (Rs)">
        <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); push(p => { minPrice ? p.set("min", minPrice) : p.delete("min"); maxPrice ? p.set("max", maxPrice) : p.delete("max"); }); }}>
          <label className="sr-only" htmlFor="min">Minimum price</label>
          <input id="min" inputMode="numeric" pattern="[0-9]*" placeholder="Min" value={minPrice} onChange={e => setMin(e.target.value.replace(/\D/g, ""))} className="input h-10" />
          <span className="text-stone">to</span>
          <label className="sr-only" htmlFor="max">Maximum price</label>
          <input id="max" inputMode="numeric" pattern="[0-9]*" placeholder="Max" value={maxPrice} onChange={e => setMax(e.target.value.replace(/\D/g, ""))} className="input h-10" />
          <button className="btn-dark btn-sm shrink-0">Apply</button>
        </form>
      </Group>
      {activeCount > 0 && (
        <button className="text-[15px] font-semibold underline underline-offset-4" onClick={() => push(p => { ["bakery", "category", "window", "min", "max", "discount", "city"].forEach(k => p.delete(k)); })}>
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="lg:hidden flex items-center gap-2">
        <button className="chip" onClick={() => setOpen(true)} aria-expanded={open}>
          Filters{activeCount ? ` (${activeCount})` : ""}
        </button>
        <SortSelect value={params.get("sort") ?? "expiry"} onChange={v => setOne("sort", v === "expiry" ? null : v)} />
        {pending && <span className="text-sm text-stone">Updating…</span>}
      </div>
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-24">{body}</div>
      </aside>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col bg-paper" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="flex items-center justify-between border-b border-line px-4 h-14">
            <span className="display text-2xl">Filters</span>
            <button className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Close</button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6">{body}</div>
          <div className="border-t border-line p-4"><button className="btn-dark w-full" onClick={() => setOpen(false)}>Show results</button></div>
        </div>
      )}
    </>
  );
}

export function SortSelect({ value, onChange }: { value: string; onChange?: (v: string) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const handle = onChange ?? ((v: string) => {
    const p = new URLSearchParams(params.toString());
    v === "expiry" ? p.delete("sort") : p.set("sort", v);
    router.push(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
  });
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Sort by</span>
      <select value={value} onChange={e => handle(e.target.value)} className="h-9 appearance-none rounded-full border border-line bg-paper pl-3.5 pr-8 text-sm font-medium focus:border-ink focus:outline-none">
        <option value="expiry">Ending soonest</option>
        <option value="discount">Biggest discount</option>
        <option value="price">Lowest price</option>
        <option value="popular">Most popular</option>
      </select>
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3 size-3.5 fill-stone" aria-hidden><path d="M5 7l5 6 5-6z" /></svg>
    </label>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[15px] font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function CheckList({ opts, selected, onToggle }: { opts: Opt[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <ul className="space-y-1">
      {opts.map(o => (
        <li key={o.value}>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1.5 hover:bg-cream">
            <span className="flex items-center gap-3">
              <input type="checkbox" checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} className="size-4 accent-ink" />
              <span className="text-[15px]">{o.label}</span>
            </span>
            {o.count != null && <span className="text-[13px] text-stone num">{o.count}</span>}
          </label>
        </li>
      ))}
    </ul>
  );
}
