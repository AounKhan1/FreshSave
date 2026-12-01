import Link from "next/link";
import { Suspense } from "react";
import { and, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getUser } from "@/lib/auth";
import {
  listProducts, getActiveCategories, getApprovedBakeries, getFavouriteIds, getSetting, DEFAULT_CAMPAIGN, renewDemoInventory, type Campaign,
} from "@/lib/queries";
import { toCard } from "@/lib/serialize";
import { WINDOWS } from "@/lib/time";
import { pkr } from "@/lib/format";
import { DepartureBoard, WindowTabs } from "@/components/home-client";
import { ProductGrid } from "@/components/product-card";
import { SearchBox } from "@/components/shop-chrome";
import { Photo, Stars } from "@/components/ui";

export const dynamic = "force-dynamic";

const CATEGORY_PHOTO: Record<string, string> = {
  cakes: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62",
  pastries: "https://images.unsplash.com/photo-1763207291761-e27bb059d851",
  breads: "https://images.unsplash.com/photo-1767065888377-e5ffb4e39645",
  "cookies-biscuits": "https://images.unsplash.com/photo-1499636136210-6f4ee915583e",
  savoury: "https://images.unsplash.com/photo-1622941367239-8acd68fa946d",
  snacks: "https://images.unsplash.com/photo-1601050690597-df0568f70950",
};

export default async function HomePage() {
  await renewDemoInventory();
  const user = await getUser();
  const signedIn = user?.role === "customer";

  const [board, popular, cats, bakeryList, favs, campaign, impact, ...windowLists] = await Promise.all([
    listProducts({ sort: "expiry", limit: 7 }),
    listProducts({ sort: "popular", limit: 8 }),
    getActiveCategories(),
    getApprovedBakeries(),
    getFavouriteIds(signedIn ? user!.id : undefined),
    getSetting<Campaign>("campaign", DEFAULT_CAMPAIGN),
    db.select({
      items: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
      saved: sql<number>`coalesce(sum((${orderItems.originalPrice} - ${orderItems.unitPrice}) * ${orderItems.quantity}), 0)::int`,
    }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(ne(orders.status, "cancelled"), gte(orders.createdAt, new Date(Date.now() - 7 * 86400_000)))),
    ...WINDOWS.map(w => listProducts({ window: w.key, sort: "expiry", limit: 60 })),
  ]);

  const allLive = await listProducts({ limit: 500 });
  const catCount = (slug: string) => allLive.filter(p => p.categorySlug === slug).length;
  const featured = bakeryList.filter(b => b.featured);
  const favIds = [...favs];
  const groups = WINDOWS.map((w, i) => ({ key: w.key, label: w.label, total: windowLists[i].length, items: windowLists[i].slice(0, 8).map(toCard) }));

  return (
    <>
      {/* hero */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pt-8 pb-14 md:px-8 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="flex flex-col justify-center">
          <h1 className="display text-[44px] leading-[1.02] sm:text-6xl lg:text-[76px]">
            Tonight’s bakes, at half the price.
          </h1>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-stone">
            Bakeries across Lahore, Karachi and Islamabad list what didn’t sell today. Reserve it here, collect before closing, and keep good food out of the bin.
          </p>
          <div className="mt-7 max-w-lg"><Suspense><SearchBox size="lg" /></Suspense></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Lahore", "Karachi", "Islamabad"].map(c => <Link key={c} href={`/browse?city=${c}`} className="chip">{c}</Link>)}
            <Link href="/browse?window=tonight" className="chip">Expiring tonight</Link>
          </div>
        </div>
        <DepartureBoard rows={board.map(p => ({ ...toCard(p) }))} />
      </section>

      {/* promotional banners */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 md:grid-cols-[1.4fr_1fr] md:px-8" aria-label="Offers">
        <Link href="/browse?sort=discount" className="group relative flex min-h-56 overflow-hidden rounded-[28px] bg-cream">
          <div className="relative z-10 flex max-w-[60%] flex-col justify-between p-6 md:p-8">
            <div>
              <p className="text-sm font-semibold text-gold">{campaign.enabled ? "Platform offer" : "Biggest markdowns"}</p>
              <h2 className="display mt-2 text-3xl leading-tight md:text-4xl">
                {campaign.enabled ? campaign.label : "Up to 60% off this evening’s cakes"}
              </h2>
            </div>
            <span className="mt-6 text-[15px] font-semibold underline underline-offset-4">Shop the deepest discounts</span>
          </div>
          <Photo src="https://images.unsplash.com/photo-1602351447937-745cb720612f" alt="Layered chocolate cake" w={800}
            className="absolute right-0 top-0 h-full w-[45%] transition-transform duration-700 group-hover:scale-[1.03]" />
        </Link>
        <Link href="/bakery/register" className="group relative flex min-h-56 overflow-hidden rounded-[28px] bg-ink text-paper">
          <Photo src="https://images.unsplash.com/photo-1568254183919-78a4f43a2877" alt="Bread shelves in a bakery" w={800}
            className="absolute inset-0 size-full opacity-45 transition-transform duration-700 group-hover:scale-[1.03]" />
          <div className="relative z-10 flex flex-col justify-between p-6 md:p-8">
            <div>
              <p className="text-sm font-semibold text-gold-soft">For bakery owners</p>
              <h2 className="display mt-2 text-3xl leading-tight">Turn the end-of-day tray into revenue.</h2>
            </div>
            <span className="mt-6 text-[15px] font-semibold underline underline-offset-4">List your bakery for free</span>
          </div>
        </Link>
      </section>

      {/* categories */}
      <section className="mx-auto mt-16 max-w-7xl px-4 md:px-8" aria-labelledby="cat-title">
        <h2 id="cat-title" className="display text-3xl md:text-4xl">Shop by category</h2>
        <div className="mt-6 grid grid-cols-3 gap-3 md:grid-cols-6">
          {cats.map(c => (
            <Link key={c.id} href={`/browse?category=${c.slug}`} className="group">
              <div className="aspect-square overflow-hidden rounded-full bg-cream">
                <Photo src={CATEGORY_PHOTO[c.slug] ?? null} alt="" w={300} className="size-full transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="mt-2.5 text-center">
                <div className="text-[15px] font-semibold">{c.name}</div>
                <div className="text-[13px] text-stone num">{catCount(c.slug)} deals</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* expiring windows */}
      <section className="mx-auto mt-20 max-w-7xl px-4 md:px-8" aria-labelledby="exp-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="exp-title" className="display text-3xl md:text-4xl">Expiring soon</h2>
          <p className="text-[15px] text-stone">Sorted by time left. Collect before the countdown ends.</p>
        </div>
        <div className="mt-6"><WindowTabs groups={groups} favIds={favIds} signedIn={signedIn} /></div>
      </section>

      {/* featured bakeries */}
      <section className="mt-20 bg-cream py-16" aria-labelledby="feat-title">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="feat-title" className="display text-3xl md:text-4xl">Featured bakeries</h2>
            <Link href="/bakeries" className="text-[15px] font-semibold underline underline-offset-4">All bakeries</Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {featured.map(b => (
              <Link key={b.id} href={`/bakeries/${b.slug}`} className="group overflow-hidden rounded-[24px] bg-paper">
                <div className="aspect-[16/10] overflow-hidden">
                  <Photo src={b.coverImage} alt={`${b.name} counter`} w={720} className="size-full transition-transform duration-700 group-hover:scale-[1.03]" />
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="display text-2xl leading-tight">{b.name}</h3>
                    <Stars rating={b.rating} />
                  </div>
                  <p className="mt-1 text-[15px] text-stone">{b.tagline}</p>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
                    <span>{b.area}, {b.city}</span>
                    <span>Pickup {b.pickupStart}–{b.pickupEnd}</span>
                    <span className="font-semibold">{b.liveCount} live deals</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* trending */}
      <section className="mx-auto mt-20 max-w-7xl px-4 md:px-8" aria-labelledby="trend-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="trend-title" className="display text-3xl md:text-4xl">Trending deals</h2>
          <Link href="/browse?sort=popular" className="text-[15px] font-semibold underline underline-offset-4">See more</Link>
        </div>
        <div className="mt-6"><ProductGrid items={popular.map(toCard)} favIds={favIds} signedIn={signedIn} /></div>
      </section>

      {/* impact */}
      <section className="mx-auto mt-24 max-w-4xl px-4 text-center md:px-8">
        <p className="display text-[28px] leading-snug md:text-[40px]">
          This week, FreshSave customers rescued <span className="num">{impact[0].items.toLocaleString("en-PK")}</span> bakes
          and kept <span className="num">{pkr(impact[0].saved)}</span> in their pockets.
        </p>
      </section>
    </>
  );
}
