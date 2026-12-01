"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./providers";
import { logout } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`display text-[26px] leading-none tracking-tight ${className}`}>
      Fresh<span className="italic">save</span>
    </span>
  );
}

function CartLink({ className = "" }: { className?: string }) {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" className={`relative inline-flex items-center gap-2 ${className}`} aria-label={`Cart, ${count} items`}>
      <BagIcon />
      <span className="hidden md:inline text-[15px] font-medium">Cart</span>
      {ready && count > 0 && (
        <span className="absolute -top-1.5 left-3.5 md:static grid min-w-5 h-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-paper num">{count}</span>
      )}
    </Link>
  );
}

export function SearchBox({ autoFocus = false, size = "md" }: { autoFocus?: boolean; size?: "md" | "lg" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  useEffect(() => setQ(params.get("q") ?? ""), [params]);
  return (
    <form role="search" onSubmit={e => { e.preventDefault(); router.push(`/browse${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}
      className={`relative flex items-center ${size === "lg" ? "h-14" : "h-11"} w-full`}>
      <svg viewBox="0 0 24 24" className="absolute left-4 size-[18px] stroke-stone fill-none" strokeWidth={2} aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <label htmlFor={`search-${size}`} className="sr-only">Search cakes, breads, bakeries</label>
      <input id={`search-${size}`} value={q} onChange={e => setQ(e.target.value)} autoFocus={autoFocus} type="search"
        placeholder="Search croissants, cheesecake, Tehzeeb…"
        className={`size-full rounded-full border border-line bg-paper pl-11 pr-4 ${size === "lg" ? "text-base" : "text-[15px]"} placeholder:text-stone/80 focus:border-ink focus:outline-none`} />
    </form>
  );
}

function AccountMenu({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, []);

  if (!user) return <Link href="/login" className="text-[15px] font-medium hover:underline underline-offset-4">Sign in</Link>;

  const links = user.role === "customer"
    ? [["/orders", "My orders"], ["/favourites", "Favourites"]]
    : user.role === "bakery" ? [["/dashboard", "Bakery dashboard"]] : [["/admin", "Admin dashboard"]];

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 text-[15px] font-medium">
        <span className="grid size-8 place-items-center rounded-full bg-cream display text-base">{user.name.charAt(0)}</span>
        <span className="hidden lg:inline">{user.name.split(" ")[0]}</span>
      </button>
      {open && (
        <div role="menu" className="animate-rise absolute right-0 top-11 z-50 w-56 rounded-2xl border border-line bg-paper p-1.5 shadow-[0_18px_40px_rgba(0,0,0,.12)]">
          <div className="px-3 py-2 text-sm text-stone truncate">{user.email}</div>
          {links.map(([href, label]) => <Link key={href} role="menuitem" href={href} className="block rounded-xl px-3 py-2 text-[15px] hover:bg-cream">{label}</Link>)}
          <form action={logout}><button role="menuitem" className="w-full rounded-xl px-3 py-2 text-left text-[15px] hover:bg-cream">Sign out</button></form>
        </div>
      )}
    </div>
  );
}

export function ShopHeader({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const nav = [["/browse", "Browse deals"], ["/bakeries", "Bakeries"]];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 md:px-8">
        <Link href="/" aria-label="FreshSave home"><Logo /></Link>
        <nav className="hidden md:flex items-center gap-6 text-[15px]" aria-label="Main">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}
              className="text-stone hover:text-ink aria-[current=page]:text-ink aria-[current=page]:font-semibold">{label}</Link>
          ))}
        </nav>
        <div className="hidden lg:block flex-1 max-w-md ml-auto"><SearchBox /></div>
        <div className="ml-auto lg:ml-0 flex items-center gap-5">
          {user?.role === "customer" && <Link href="/favourites" className="hidden md:inline text-[15px] font-medium hover:underline underline-offset-4">Favourites</Link>}
          <CartLink />
          <AccountMenu user={user} />
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const tabs: [string, string, React.ReactNode][] = [
    ["/", "Home", <HomeIcon key="h" />],
    ["/browse", "Browse", <GridIcon key="g" />],
    ["/cart", "Cart", <BagIcon key="b" />],
    [signedIn ? "/orders" : "/login", signedIn ? "Orders" : "Sign in", <ReceiptIcon key="r" />],
  ];
  return (
    <nav aria-label="Primary" className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-4">
        {tabs.map(([href, label, icon]) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${active ? "text-ink" : "text-stone"}`}>
                {icon}
                {label}
                {href === "/cart" && ready && count > 0 && <span className="absolute top-1.5 left-1/2 ml-2 grid min-w-4 h-4 place-items-center rounded-full bg-gold px-1 text-[10px] text-paper num">{count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const iconCls = "size-[22px] fill-none stroke-current";
function BagIcon() { return <svg viewBox="0 0 24 24" className={iconCls} strokeWidth={1.7} aria-hidden><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>; }
function HomeIcon() { return <svg viewBox="0 0 24 24" className={iconCls} strokeWidth={1.7} aria-hidden><path d="M4 10.5 12 4l8 6.5V20H4z" /><path d="M10 20v-5h4v5" /></svg>; }
function GridIcon() { return <svg viewBox="0 0 24 24" className={iconCls} strokeWidth={1.7} aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>; }
function ReceiptIcon() { return <svg viewBox="0 0 24 24" className={iconCls} strokeWidth={1.7} aria-hidden><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></svg>; }

export function ShopFooter() {
  return (
    <footer className="mt-24 bg-ink text-paper pb-20 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo className="text-paper" />
          <p className="mt-4 max-w-sm text-[15px] text-paper/70">Good bakes shouldn’t end up in the bin. Reserve today’s unsold cakes, breads and pastries at a fraction of the price, then collect before closing.</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-gold-soft">Shop</h2>
          <ul className="mt-3 space-y-2 text-[15px] text-paper/80">
            <li><Link href="/browse?window=tonight" className="hover:text-paper">Expiring tonight</Link></li>
            <li><Link href="/browse" className="hover:text-paper">All deals</Link></li>
            <li><Link href="/bakeries" className="hover:text-paper">Bakeries</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-gold-soft">For bakeries</h2>
          <ul className="mt-3 space-y-2 text-[15px] text-paper/80">
            <li><Link href="/bakery/register" className="hover:text-paper">List your bakery</Link></li>
            <li><Link href="/login?as=bakery" className="hover:text-paper">Bakery sign in</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-gold-soft">FreshSave</h2>
          <ul className="mt-3 space-y-2 text-[15px] text-paper/80">
            <li><Link href="/demo" className="hover:text-paper">Demo accounts</Link></li>
            <li><Link href="/admin/login" className="hover:text-paper">Admin</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-paper/15">
        <p className="mx-auto max-w-7xl px-4 py-5 text-[13px] text-paper/55 md:px-8">
          Demo marketplace. Bakery names are used as sample vendors with invented listings and prices; FreshSave is not affiliated with them. Online payment is simulated. All times are Pakistan Standard Time.
        </p>
      </div>
    </footer>
  );
}
