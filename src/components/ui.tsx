"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { countdownLabel, countdownParts } from "@/lib/time";
import { img } from "@/lib/format";

/** Image with graceful fallback: a cream plate with the product's initial if the photo fails. */
export function Photo({ src, alt, w = 640, className = "", priority = false }: { src: string | null; alt: string; w?: number; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const url = img(src, w);
  // catch images that failed before hydration attached onError
  useEffect(() => { const el = ref.current; if (el && el.complete && el.naturalWidth === 0) setFailed(true); }, [url]);
  if (!url || failed) {
    return (
      <div className={`flex items-center justify-center bg-cream text-gold ${className}`} role="img" aria-label={alt}>
        <span className="display text-5xl opacity-70">{alt.charAt(0)}</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={url} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}

/** Shared 1-second clock so every countdown on the page ticks together. */
const listeners = new Set<(n: number) => void>();
let timer: ReturnType<typeof setInterval> | null = null;
function useNow(enabled = true) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    setNow(Date.now());
    listeners.add(setNow);
    if (!timer) timer = setInterval(() => { const n = Date.now(); listeners.forEach(l => l(n)); }, 1000);
    return () => { listeners.delete(setNow); if (!listeners.size && timer) { clearInterval(timer); timer = null; } };
  }, [enabled]);
  return now;
}

export function Countdown({ to, variant = "label", onExpire }: { to: string | Date; variant?: "label" | "clock"; onExpire?: () => void }) {
  const now = useNow();
  const target = new Date(to).getTime();
  const ms = now == null ? null : target - now;
  useEffect(() => { if (ms != null && ms <= 0) onExpire?.(); }, [ms, onExpire]);
  if (ms == null) return <span className="num opacity-0">00:00:00</span>;
  if (variant === "clock") {
    if (ms <= 0) return <span className="num">Expired</span>;
    const { h, m, s } = countdownParts(ms);
    return <span className="num" aria-label={`${h} hours ${m} minutes left`}>{String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</span>;
  }
  return <span className="num">{countdownLabel(ms)}</span>;
}

export function useIsExpired(to: string | Date) {
  const now = useNow();
  return now != null && new Date(to).getTime() <= now;
}

/** Milliseconds until `to`, or null before hydration (avoids server/client mismatch). */
export function useMsLeft(to: string | Date) {
  const now = useNow();
  return now == null ? null : new Date(to).getTime() - now;
}

/**
 * useActionState without React's automatic form reset, so a validation error never wipes what the user typed.
 */
export function useFormAction<S>(fn: (prev: S | undefined, fd: FormData) => Promise<S | undefined>) {
  const [state, action, pending] = useActionState(fn, undefined);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
  return [state, onSubmit, pending] as const;
}

export function SubmitButton({ children, pendingLabel, className = "btn-dark", pending: pendingProp, ...rest }: { children: ReactNode; pendingLabel?: string; className?: string; pending?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" disabled={pending || rest.disabled} aria-busy={pending} className={className} {...rest}>
      {pending && <Spinner />}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-4 rounded-full border-2 border-current border-r-transparent animate-spin ${className}`} />;
}

export function Stars({ rating, count }: { rating: number | string; count?: number }) {
  const r = Number(rating);
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <svg viewBox="0 0 20 20" className="size-4 fill-gold" aria-hidden><path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z" /></svg>
      <span className="font-semibold num">{r.toFixed(1)}</span>
      {count != null && <span className="text-stone num">({count.toLocaleString("en-PK")})</span>}
    </span>
  );
}
