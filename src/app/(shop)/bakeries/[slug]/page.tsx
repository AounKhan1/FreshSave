import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, orders } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { listProducts, getActiveCategories, getFavouriteIds, renewDemoInventory } from "@/lib/queries";
import { toCard } from "@/lib/serialize";
import { ProductGrid } from "@/components/product-card";
import { Photo, Stars } from "@/components/ui";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function getBakery(slug: string) {
  const [b] = await db.select().from(bakeries).where(and(eq(bakeries.slug, slug), eq(bakeries.status, "approved"))).limit(1);
  return b;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await getBakery((await params).slug);
  return { title: b ? `${b.name} surplus deals` : "Bakery not found" };
}

export default async function BakeryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ category?: string }> }) {
  await renewDemoInventory();
  const { slug } = await params;
  const { category } = await searchParams;
  const b = await getBakery(slug);
  if (!b) notFound();

  const user = await getUser();
  const signedIn = user?.role === "customer";
  const [items, cats, favs, stats] = await Promise.all([
    listProducts({ bakery: [slug], category: category ? [category] : undefined, sort: "expiry" }),
    getActiveCategories(),
    getFavouriteIds(signedIn ? user!.id : undefined),
    db.select({ n: sql<number>`count(*)::int` }).from(orders).where(and(eq(orders.bakeryId, b.id), ne(orders.status, "cancelled"))),
  ]);
  const allHere = category ? await listProducts({ bakery: [slug] }) : items;
  const catsHere = cats.filter(c => allHere.some(p => p.categorySlug === c.slug));

  return (
    <>
      <section className="relative">
        <div className="h-56 md:h-80 overflow-hidden bg-cream">
          <Photo src={b.coverImage} alt={`${b.name} counter`} w={1600} priority className="size-full" />
        </div>
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="relative -mt-16 rounded-[28px] bg-paper p-6 shadow-[0_20px_50px_rgba(0,0,0,.08)] md:-mt-24 md:p-8">
            <div className="grid gap-8 md:grid-cols-[1.5fr_1fr]">
              <div>
                <h1 className="display text-4xl md:text-6xl leading-none">{b.name}</h1>
                <p className="mt-3 text-[17px] text-stone">{b.tagline}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
                  <Stars rating={b.rating} count={b.ratingCount} />
                  <span>{b.area}, {b.city}</span>
                  <span className="num">{stats[0].n} FreshSave orders</span>
                </div>
                {b.description && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed">{b.description}</p>}
              </div>
              <div className="rounded-2xl bg-cream p-5">
                <h2 className="text-[15px] font-semibold">Pickup</h2>
                <dl className="mt-3 space-y-2 text-[15px]">
                  <div><dt className="text-stone text-[13px]">Address</dt><dd>{b.address}</dd></div>
                  <div><dt className="text-stone text-[13px]">Pickup window, daily</dt><dd className="num">{b.pickupStart} to {b.pickupEnd} (PKT)</dd></div>
                  <div><dt className="text-stone text-[13px]">Phone</dt><dd><a href={`tel:${b.phone}`} className="underline underline-offset-4">{b.phone}</a></dd></div>
                </dl>
                <p className="mt-4 text-[13px] text-stone">Show your order number at the counter. Unpaid orders are held until the item’s expiry time.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl px-4 md:px-8" aria-labelledby="avail">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="avail" className="display text-3xl md:text-4xl">Available now</h2>
          <div className="flex flex-wrap gap-2">
            <Link href={`/bakeries/${slug}`} className="chip" data-active={!category}>All</Link>
            {catsHere.map(c => <Link key={c.id} href={`/bakeries/${slug}?category=${c.slug}`} className="chip" data-active={category === c.slug}>{c.name}</Link>)}
          </div>
        </div>
        <div className="mt-6">
          {items.length ? <ProductGrid items={items.map(toCard)} favIds={[...favs]} signedIn={signedIn} /> : (
            <p className="rounded-2xl bg-cream px-6 py-12 text-center text-stone">{b.name} has nothing listed right now. Surplus usually goes up after {b.pickupStart}.</p>
          )}
        </div>
      </section>
    </>
  );
}
