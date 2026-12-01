"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/* ---------------- cart ---------------- */
export type CartLine = {
  productId: number; name: string; imageUrl: string | null; bakeryId: number; bakeryName: string; bakerySlug: string;
  unitPrice: number; originalPrice: number; maxQty: number; expiresAt: string; qty: number;
};

type CartCtx = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  subtotal: number;
  add: (line: Omit<CartLine, "qty">, qty?: number) => boolean;
  setQty: (productId: number, qty: number) => void;
  remove: (productId: number) => void;
  clear: (productIds?: number[]) => void;
  replace: (lines: CartLine[]) => void;
};

const CartContext = createContext<CartCtx | null>(null);
const KEY = "freshsave-cart-v1";

function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed: CartLine[] = JSON.parse(raw);
        setLines(parsed.filter(l => new Date(l.expiresAt).getTime() > Date.now()));
      }
    } catch { /* storage unavailable */ }
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) try { setLines(e.newValue ? JSON.parse(e.newValue) : []); } catch { /* ignore */ }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage unavailable */ }
  }, [lines, ready]);

  const add = useCallback((line: Omit<CartLine, "qty">, qty = 1) => {
    let ok = true;
    setLines(prev => {
      const existing = prev.find(l => l.productId === line.productId);
      if (existing) {
        const next = Math.min(existing.qty + qty, line.maxQty);
        if (next === existing.qty) ok = false;
        return prev.map(l => (l.productId === line.productId ? { ...l, ...line, qty: next } : l));
      }
      return [...prev, { ...line, qty: Math.min(qty, line.maxQty) }];
    });
    return ok;
  }, []);

  const setQty = useCallback((productId: number, qty: number) => {
    setLines(prev => qty <= 0 ? prev.filter(l => l.productId !== productId) : prev.map(l => (l.productId === productId ? { ...l, qty: Math.min(qty, l.maxQty) } : l)));
  }, []);
  const remove = useCallback((productId: number) => setLines(prev => prev.filter(l => l.productId !== productId)), []);
  const clear = useCallback((ids?: number[]) => setLines(prev => (ids ? prev.filter(l => !ids.includes(l.productId)) : [])), []);
  const replace = useCallback((next: CartLine[]) => setLines(next), []);

  const value = useMemo<CartCtx>(() => ({
    lines, ready, add, setQty, remove, clear, replace,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + l.qty * l.unitPrice, 0),
  }), [lines, ready, add, setQty, remove, clear, replace]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart outside provider");
  return c;
}

/* ---------------- toasts ---------------- */
type Toast = { id: number; message: string; tone: "default" | "error" | "success"; action?: { label: string; href: string } };
const ToastContext = createContext<(t: Omit<Toast, "id">) => void>(() => {});

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const id = useRef(0);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const tid = ++id.current;
    setToasts(prev => [...prev.slice(-2), { ...t, id: tid }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== tid)), 3800);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="fixed z-[70] left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 flex flex-col gap-2 w-[min(92vw,420px)] pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`animate-rise pointer-events-auto flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-[15px] shadow-[0_10px_30px_rgba(0,0,0,.18)] ${t.tone === "error" ? "bg-danger text-paper" : "bg-ink text-paper"}`}>
            <span>{t.message}</span>
            {t.action && <a href={t.action.href} className="shrink-0 font-semibold text-gold-soft underline underline-offset-4">{t.action.label}</a>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);

/* ---------------- confirm dialog ---------------- */
type ConfirmOpts = { title: string; body?: string; confirmLabel: string; tone?: "danger" | "default" };
const ConfirmContext = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);

function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null);
  const resolver = useRef<(v: boolean) => void>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const confirm = useCallback((o: ConfirmOpts) => {
    setOpts(o);
    return new Promise<boolean>(res => { resolver.current = res; });
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (opts && !d.open) d.showModal();
    if (!opts && d.open) d.close();
  }, [opts]);

  const close = (v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null); };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog ref={dialogRef} onCancel={e => { e.preventDefault(); close(false); }}
        className="m-auto w-[min(92vw,440px)] rounded-3xl p-0 backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]">
        {opts && (
          <div className="p-6">
            <h2 className="display text-2xl">{opts.title}</h2>
            {opts.body && <p className="mt-2 text-stone">{opts.body}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => close(false)} autoFocus>Keep it</button>
              <button className={opts.tone === "danger" ? "btn-danger" : "btn-dark"} onClick={() => close(true)}>{opts.confirmLabel}</button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmContext);

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <CartProvider>{children}</CartProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
