import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, categories, favourites, products } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { productCardFields } from "@/lib/queries";
import { toCard } from "@/lib/serialize";
import { ProductGrid } from "@/components/product-card";

export const metadata: Metadata = { title: "Favourites" };
export const dynamic = "force-dynamic";

export default async function FavouritesPage() {
  const user = await requireRole("customer", "/favourites");
  const rows = await db.select(productCardFields).from(favourites)
    .innerJoin(products, eq(products.id, favourites.productId))
    .innerJoin(bakeries, eq(bakeries.id, products.bakeryId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(favourites.userId, user.id), eq(bakeries.status, "approved")))
    .orderBy(desc(favourites.createdAt));
  const now = Date.now();
  const live = rows.filter(r => r.quantity > 0 && new Date(r.expiresAt).getTime() > now);
  const gone = rows.filter(r => !live.includes(r));
  const ids = rows.map(r => r.id);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
      <h1 className="display text-4xl md:text-5xl">Favourites</h1>
      {!rows.length ? (
        <div className="mt-8 rounded-[28px] bg-cream px-6 py-16 text-center">
          <h2 className="display text-3xl">Nothing saved yet</h2>
          <p className="mx-auto mt-3 max-w-md text-stone">Tap the heart on any bake to keep it here while you decide.</p>
          <Link href="/browse" className="btn-dark mt-6">Browse deals</Link>
        </div>
      ) : (
        <>
          <p className="mt-2 text-[15px] text-stone">{live.length} still available</p>
          <div className="mt-8"><ProductGrid items={live.map(toCard)} favIds={ids} signedIn /></div>
          {gone.length > 0 && (
            <section className="mt-16">
              <h2 className="text-[15px] font-semibold text-stone">Sold out or expired</h2>
              <div className="mt-4 opacity-60"><ProductGrid items={gone.map(toCard)} favIds={ids} signedIn /></div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
