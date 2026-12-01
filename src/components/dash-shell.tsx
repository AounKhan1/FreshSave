"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { Logo } from "./shop-chrome";

export type NavItem = { href: string; label: string; badge?: number };

export function DashShell({ nav, title, subtitle, children }: { nav: NavItem[]; title: string; subtitle: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => href === nav[0].href ? pathname === href : pathname.startsWith(href);
  return (
    <div className="min-h-dvh bg-[#fbfaf7] lg:grid lg:grid-cols-[248px_1fr] lg:bg-[linear-gradient(to_right,#fff_247px,var(--color-line)_247px,var(--color-line)_248px,#fbfaf7_248px)]">
      <aside className="hidden lg:flex flex-col border-r border-line bg-paper px-4 py-6 sticky top-0 h-dvh">
        <Link href="/" className="px-2" aria-label="FreshSave storefront"><Logo /></Link>
        <div className="mt-6 px-2">
          <div className="text-[15px] font-semibold leading-tight">{title}</div>
          <div className="text-[13px] text-stone">{subtitle}</div>
        </div>
        <nav className="mt-6 flex-1 space-y-0.5" aria-label="Dashboard">
          {nav.map(n => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined}
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] text-stone hover:bg-cream hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper">
              {n.label}
              {!!n.badge && <span className="grid min-w-5 h-5 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-paper num">{n.badge}</span>}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-line pt-4">
          <Link href="/" className="block rounded-xl px-3 py-2 text-[14px] text-stone hover:bg-cream hover:text-ink">View marketplace</Link>
          <form action={logout}><button className="w-full rounded-xl px-3 py-2 text-left text-[14px] text-stone hover:bg-cream hover:text-ink">Sign out</button></form>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="lg:hidden sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/" aria-label="FreshSave storefront"><Logo className="text-[22px]" /></Link>
            <form action={logout}><button className="text-[14px] font-medium">Sign out</button></form>
          </div>
          <nav className="flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none]" aria-label="Dashboard">
            {nav.map(n => (
              <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className="chip shrink-0">
                {n.label}{!!n.badge && <span className="num text-gold">{n.badge}</span>}
              </Link>
            ))}
          </nav>
        </header>
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</div>
      </div>
    </div>
  );
}

export function PageHead({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-4xl leading-tight">{title}</h1>
        {sub && <div className="mt-1 text-[15px] text-stone">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

export function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="panel p-5">
      <div className="text-[13px] text-stone">{label}</div>
      <div className="mt-2 text-[28px] font-semibold leading-none num">{value}</div>
      {note && <div className="mt-2 text-[13px] text-stone">{note}</div>}
    </div>
  );
}
