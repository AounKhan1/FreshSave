import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, categories, products } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { getFavouriteIds, listProducts } from "@/lib/queries";
import { toCard } from "@/lib/serialize";
import { discountPct, pkr } from "@/lib/format";
import { relativeDayPKT } from "@/lib/time";
import { Photo, Stars } from "@/components/ui";
import { ProductGrid, FavButton } from "@/components/product-card";
import { BuyBox } from "@/components/buy-box";

export const dynamic = "force-dynamic";

async function getProduct(id: number) {
  if (!Number.isInteger(id) || id <= 0) return null;
  const [row] = await db.select({ p: products, b: bakeries, c: categories })
    .from(products).innerJoin(bakeries, eq(bakeries.id, products.bakeryId)).innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.id, id), eq(bakeries.status, "approved"))).limit(1);
  if (!row || row.p.status === "removed") return null;
  return row;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await getProduct(Number((await params).id));
  return { title: r ? `${r.p.name} from ${r.b.name}` : "Not found" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const r = await getProduct(Number((await params).id));
  if (!r) notFound();
  const { p, b, c } = r;
  const user = await getUser();
  const signedIn = user?.role === "customer";
  const [favs, more] = await Promise.all([
    getFavouriteIds(signedIn ? user!.id : undefined),
    listProducts({ bakery: [b.slug], limit: 9 }),
  ]);
  const pct = discountPct(p.originalPrice, p.discountPrice);
  const now = new Date();
  const unavailable = p.status !== "active" ? "This listing has been taken down." : p.expiresAt <= now ? "This bake has passed its expiry time and can no longer be ordered." : p.quantity <= 0 ? "Sold out. Someone got here first." : null;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 md:px-8">
      <nav aria-label="Breadcrumb" className="text-[14px] text-stone">
        <ol className="flex flex-wrap gap-1.5">
          <li><Link href="/browse" className="hover:text-ink">Deals</Link> /</li>
          <li><Link href={`/browse?category=${c.slug}`} className="hover:text-ink">{c.name}</Link> /</li>
          <li><Link href={`/bakeries/${b.slug}`} className="hover:text-ink">{b.name}</Link></li>
        </ol>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="relative">
          <div className="aspect-square overflow-hidden rounded-[28px] bg-cream">
            <Photo src={p.imageUrl} alt={p.name} w={1200} priority className="size-full" />
          </div>
          <FavButton productId={p.id} initial={favs.has(p.id)} signedIn={signedIn} className="absolute right-4 top-4 size-11" />
        </div>

        <div>
          <Link href={`/bakeries/${b.slug}`} className="text-[15px] font-semibold underline-offset-4 hover:underline">{b.name}</Link>
          <h1 className="display mt-2 text-4xl leading-[1.05] md:text-5xl">{p.name}</h1>
          <div className="mt-5 flex items-baseline gap-4 num">
            <span className="text-3xl font-bold">{pkr(p.discountPrice)}</span>
            <s className="text-lg text-stone">{pkr(p.originalPrice)}</s>
            <span className="badge bg-ink text-paper">{pct}% off</span>
          </div>
          <p className="mt-1 text-[14px] text-stone num">You save {pkr(p.originalPrice - p.discountPrice)} per item</p>

          <BuyBox unavailable={unavailable} product={toCard({
            ...p, bakeryId: b.id, bakeryName: b.name, bakerySlug: b.slug, bakeryArea: b.area, bakeryCity: b.city, categoryName: c.name, categorySlug: c.slug,
          })} bestBefore={relativeDayPKT(p.expiresAt, now)} />

          <div className="mt-8 space-y-6 border-t border-line pt-6">
            <section>
              <h2 className="text-[15px] font-semibold">About this bake</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-stone">{p.description || "Freshly baked today and listed before closing."}</p>
            </section>
            <section className="rounded-2xl bg-cream p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[15px] font-semibold">Collect from {b.name}</h2>
                <Stars rating={b.rating} count={b.ratingCount} />
              </div>
              <p className="mt-2 text-[15px]">{b.address}</p>
              <p className="mt-1 text-[15px] num">Pickup daily {b.pickupStart} to {b.pickupEnd} (PKT)</p>
              <p className="mt-3 text-[13px] text-stone">Pay cash at the counter, or pay online now (simulated). Bring your order number.</p>
            </section>
          </div>
        </div>
      </div>

      {more.filter(m => m.id !== p.id).length > 0 && (
        <section className="mt-20" aria-labelledby="more">
          <h2 id="more" className="display text-3xl">More from {b.name}</h2>
          <div className="mt-6"><ProductGrid items={more.filter(m => m.id !== p.id).slice(0, 8).map(toCard)} favIds={[...favs]} signedIn={signedIn} /></div>
        </section>
      )}
    </div>
  );
}
