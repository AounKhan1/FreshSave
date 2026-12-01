import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, categories, products } from "@/db/schema";
import { discountPct, pkr } from "@/lib/format";
import { PageHead } from "@/components/dash-shell";
import { ListingToggle } from "@/components/admin-ui";
import { Countdown, Photo } from "@/components/ui";

export const metadata: Metadata = { title: "Listings" };

const TABS = [["live", "Live"], ["expired", "Expired"], ["soldout", "Sold out"], ["hidden", "Taken down"], ["all", "All"]] as const;

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ tab?: string; bakery?: string }> }) {
  const { tab, bakery } = await searchParams;
  const active = TABS.find(t => t[0] === tab)?.[0] ?? "live";
  const rows = await db.select({ p: products, bakeryName: bakeries.name, bakerySlug: bakeries.slug, category: categories.name })
    .from(products).innerJoin(bakeries, eq(bakeries.id, products.bakeryId)).innerJoin(categories, eq(categories.id, products.categoryId))
    .where(ne(products.status, "removed")).orderBy(asc(products.expiresAt), desc(products.id));
  const now = Date.now();
  const stateOf = (p: typeof rows[number]["p"]) => p.status === "hidden" ? "hidden" : p.expiresAt.getTime() <= now ? "expired" : p.quantity <= 0 ? "soldout" : "live";
  const scoped = bakery ? rows.filter(r => r.bakerySlug === bakery) : rows;
  const shown = active === "all" ? scoped : scoped.filter(r => stateOf(r.p) === active);
  const bakeryNames = [...new Map(rows.map(r => [r.bakerySlug, r.bakeryName])).entries()];
  const href = (t: string, b?: string) => `/admin/products?tab=${t}${b ? `&bakery=${b}` : ""}`;

  return (
    <>
      <PageHead title="Listings" sub="Monitor every product on the marketplace. Expired listings are hidden from customers automatically." />
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => <Link key={k} href={href(k, bakery)} className="chip" aria-current={k === active ? "page" : undefined}>{l} <span className="num opacity-60">{k === "all" ? scoped.length : scoped.filter(r => stateOf(r.p) === k).length}</span></Link>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={href(active)} className="chip" data-active={!bakery}>All bakeries</Link>
        {bakeryNames.map(([slug, name]) => <Link key={slug} href={href(active, slug)} className="chip" data-active={bakery === slug}>{name}</Link>)}
      </div>
      <div className="panel mt-6 overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-[14px]">
          <thead className="border-b border-line bg-cream/50 text-[13px] text-stone">
            <tr><th className="px-4 py-3 font-medium">Product</th><th className="px-4 py-3 font-medium">Bakery</th><th className="px-4 py-3 font-medium">Price</th><th className="px-4 py-3 text-right font-medium">Stock</th><th className="px-4 py-3 font-medium">Expires</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map(({ p, bakeryName, category }) => (
              <tr key={p.id}>
                <td className="px-4 py-3"><div className="flex items-center gap-3"><Photo src={p.imageUrl} alt="" w={100} className="size-10 shrink-0 rounded-lg" /><div><Link href={`/products/${p.id}`} className="font-semibold hover:underline underline-offset-4">{p.name}</Link><div className="text-[13px] text-stone">{category}</div></div></div></td>
                <td className="px-4 py-3">{bakeryName}</td>
                <td className="px-4 py-3 num">{pkr(p.discountPrice)} <span className="text-[13px] text-stone">({discountPct(p.originalPrice, p.discountPrice)}% off)</span></td>
                <td className="px-4 py-3 text-right num">{p.quantity}</td>
                <td className="px-4 py-3 num">{p.expiresAt.getTime() <= now ? <span className="text-stone">Passed</span> : <Countdown to={p.expiresAt.toISOString()} />}</td>
                <td className="px-4 py-3 text-right"><ListingToggle id={p.id} name={p.name} status={p.status} /></td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-stone">No listings in this view.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
