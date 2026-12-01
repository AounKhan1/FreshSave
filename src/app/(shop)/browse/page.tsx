import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { listProducts, getActiveCategories, getApprovedBakeries, getCities, getFavouriteIds, renewDemoInventory, type ProductFilters } from "@/lib/queries";
import { toCard } from "@/lib/serialize";
import { WINDOWS, type ExpiryWindow } from "@/lib/time";
import { ProductGrid } from "@/components/product-card";
import { Filters, SortSelect } from "@/components/filters";
import { SearchBox } from "@/components/shop-chrome";

export const metadata: Metadata = { title: "Browse deals" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? undefined;
const num = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export default async function BrowsePage({ searchParams }: { searchParams: Promise<SP> }) {
  await renewDemoInventory();
  const sp = await searchParams;
  const windowKey = one(sp.window);
  const sort = one(sp.sort);
  const filters: ProductFilters = {
    q: one(sp.q)?.slice(0, 80),
    bakery: one(sp.bakery)?.split(",").filter(Boolean),
    category: one(sp.category)?.split(",").filter(Boolean),
    window: WINDOWS.some(w => w.key === windowKey) ? (windowKey as ExpiryWindow) : undefined,
    minPrice: num(one(sp.min)),
    maxPrice: num(one(sp.max)),
    minDiscount: num(one(sp.discount)),
    city: one(sp.city),
    sort: (["expiry", "discount", "price", "popular"] as const).find(s => s === sort) ?? "expiry",
  };

  const user = await getUser();
  const signedIn = user?.role === "customer";
  const [items, cats, bakeryList, cities, favs, all] = await Promise.all([
    listProducts(filters), getActiveCategories(), getApprovedBakeries(), getCities(),
    getFavouriteIds(signedIn ? user!.id : undefined), listProducts({ limit: 500 }),
  ]);

  const heading = filters.q ? `Results for “${filters.q}”`
    : filters.window ? WINDOWS.find(w => w.key === filters.window)!.label
    : filters.category?.length === 1 ? cats.find(c => c.slug === filters.category![0])?.name ?? "All deals"
    : filters.city ? `Deals in ${filters.city}`
    : "All deals";

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
      <div className="lg:hidden mb-4"><Suspense><SearchBox /></Suspense></div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl md:text-5xl">{heading}</h1>
          <p className="mt-2 text-[15px] text-stone num">{items.length} {items.length === 1 ? "bake" : "bakes"} available for pickup</p>
        </div>
        <div className="hidden lg:block"><Suspense><SortSelect value={filters.sort ?? "expiry"} /></Suspense></div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr]">
        <Suspense>
          <Filters
            categories={cats.map(c => ({ value: c.slug, label: c.name, count: all.filter(p => p.categorySlug === c.slug).length }))}
            bakeries={bakeryList.map(b => ({ value: b.slug, label: b.name, count: b.liveCount }))}
            cities={cities}
          />
        </Suspense>
        <div>
          {items.length ? (
            <ProductGrid items={items.map(toCard)} favIds={[...favs]} signedIn={signedIn} />
          ) : (
            <div className="rounded-[24px] bg-cream px-6 py-16 text-center">
              <h2 className="display text-3xl">Nothing matches those filters</h2>
              <p className="mx-auto mt-3 max-w-md text-stone">Try a wider expiry window or remove a filter. New surplus is usually listed between 4 pm and 8 pm.</p>
              <Link href="/browse" className="btn-dark mt-6">Clear filters</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
