"use client";

import { useState } from "react";
import { pkr } from "@/lib/format";

export type Fmt = "pkr" | "items" | "sold" | "orders";
const fmtFn = (f: Fmt) => (n: number) => f === "pkr" ? pkr(n) : `${n.toLocaleString("en-PK")} ${f === "items" ? "items" : f === "sold" ? "sold" : "orders"}`;

/**
 * Single-series column chart: one hue (ink), recessive grid, 4px rounded tops anchored to the baseline,
 * 2px gaps between bars, hover tooltip with a hit target taller than the mark. A table view is offered.
 */
export function ColumnChart({ data, format: fmt, label }: { data: { label: string; value: number; sub?: string }[]; format: Fmt; label: string }) {
  const format = fmtFn(fmt);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...data.map(d => d.value));
  const nice = niceMax(max);
  const ticks = [0, nice / 2, nice];
  const H = 180;

  return (
    <figure>
      <div className="flex items-center justify-end">
        <button className="text-[13px] text-stone underline underline-offset-4" onClick={() => setTable(t => !t)} aria-pressed={table}>{table ? "Show chart" : "Show table"}</button>
      </div>
      {table ? (
        <table className="mt-2 w-full text-[14px]">
          <caption className="sr-only">{label}</caption>
          <thead><tr className="text-left text-[13px] text-stone"><th className="py-1.5 font-medium">Day</th><th className="py-1.5 text-right font-medium">Value</th></tr></thead>
          <tbody className="divide-y divide-line">{data.map(d => <tr key={d.label}><td className="py-1.5">{d.label}</td><td className="py-1.5 text-right num">{format(d.value)}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="relative mt-2 flex gap-3" role="img" aria-label={`${label}. Highest ${format(max)}.`}>
          <div className="relative w-14 shrink-0" style={{ height: H }} aria-hidden>
            {ticks.map(t => (
              <span key={t} className="absolute right-0 -translate-y-1/2 text-[11px] text-stone num" style={{ top: H - (t / nice) * H }}>{compact(t)}</span>
            ))}
          </div>
          <div className="relative flex-1" style={{ height: H }}>
            {ticks.map(t => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: H - (t / nice) * H }} aria-hidden />)}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {data.map((d, i) => (
                <div key={d.label} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.label}: ${format(d.value)}`}>
                  <div className={`w-full rounded-t-[4px] transition-colors ${hover === i ? "bg-gold" : "bg-ink"}`} style={{ height: `${Math.max(d.value ? 2 : 0, (d.value / nice) * 100)}%` }} />
                  {hover === i && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-paper shadow-lg">
                      <div className="text-paper/60">{d.label}</div>
                      <div className="font-semibold num">{format(d.value)}</div>
                      {d.sub && <div className="text-paper/60 num">{d.sub}</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {!table && (
        <div className="ml-[4.25rem] mt-2 flex justify-between text-[11px] text-stone" aria-hidden>
          <span>{data[0]?.label}</span><span>{data[Math.floor(data.length / 2)]?.label}</span><span>{data.at(-1)?.label}</span>
        </div>
      )}
    </figure>
  );
}

/** Ranked horizontal bars (single series) with the value as a direct label. */
export function RankBars({ data, format: fmt }: { data: { label: string; value: number; sub?: string }[]; format: Fmt }) {
  const format = fmtFn(fmt);
  const max = Math.max(1, ...data.map(d => d.value));
  if (!data.length) return <p className="py-6 text-[14px] text-stone">No sales in this period yet.</p>;
  return (
    <ul className="space-y-3">
      {data.map(d => (
        <li key={d.label}>
          <div className="flex justify-between gap-3 text-[14px]">
            <span className="truncate">{d.label}</span>
            <span className="shrink-0 font-semibold num">{format(d.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-cream" aria-hidden>
            <div className="h-2 rounded-full bg-ink" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
          {d.sub && <div className="mt-1 text-[12px] text-stone">{d.sub}</div>}
        </li>
      ))}
    </ul>
  );
}

function niceMax(n: number) {
  const p = Math.pow(10, Math.floor(Math.log10(n)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= n) return m * p;
  return 10 * p;
}
function compact(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}
