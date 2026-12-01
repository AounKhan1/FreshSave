import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { PageHead } from "@/components/dash-shell";
import { ProductTable, SavedToast, type Row } from "@/components/bakery-products";

export const metadata: Metadata = { title: "Products & inventory" };

const TABS = [
  { key: "live", label: "Live" },
  { key: "soldout", label: "Sold out" },
  { key: "expired", label: "Expired" },
  { key: "hidden", label: "Hidden" },
  { key: "all", label: "All" },
] as const;

export default async function BakeryProducts({ searchParams }: { searchParams: Promise<{ tab?: string; saved?: string }> }) {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery || bakery.status !== "approved") return <PageHead title="Products & inventory" sub="You can list products once your bakery is approved." />;
  const { tab, saved } = await searchParams;
  const active = TABS.find(t => t.key === tab)?.key ?? "live";

  const raw = await db.select({ p: products, category: categories.name }).from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.bakeryId, bakery.id), ne(products.status, "removed")))
    .orderBy(asc(products.expiresAt));
  const now = Date.now();
  const rows: Row[] = raw.map(({ p, category }) => ({
    id: p.id, name: p.name, imageUrl: p.imageUrl, category, originalPrice: p.originalPrice, discountPrice: p.discountPrice,
    quantity: p.quantity, soldCount: p.soldCount, expiresAt: p.expiresAt.toISOString(), status: p.status,
    state: p.status === "hidden" ? "hidden" : p.expiresAt.getTime() <= now ? "expired" : p.quantity <= 0 ? "soldout" : "live",
  }));
  const shown = active === "all" ? rows : rows.filter(r => r.state === active);
  const count = (k: string) => (k === "all" ? rows.length : rows.filter(r => r.state === k).length);

  return (
    <>
      <SavedToast name={saved} />
      <PageHead title="Products & inventory" sub="Expired listings are hidden from customers automatically. Relist them with a new expiry if they’re still good."
        action={<Link href="/dashboard/products/new" className="btn-dark">Add a product</Link>} />
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Filter products">
        {TABS.map(t => <Link key={t.key} href={`/dashboard/products?tab=${t.key}`} className="chip" aria-current={t.key === active ? "page" : undefined}>{t.label} <span className="num opacity-60">{count(t.key)}</span></Link>)}
      </nav>
      {shown.length ? <ProductTable rows={shown} /> : (
        <div className="panel p-10 text-center">
          <p className="display text-2xl">{active === "live" ? "Nothing live right now" : "Nothing here"}</p>
          <p className="mt-2 text-stone">{active === "live" ? "List this evening’s surplus and it goes live immediately." : "Products move here automatically as their state changes."}</p>
          {active === "live" && <Link href="/dashboard/products/new" className="btn-dark mt-5">Add a product</Link>}
        </div>
      )}
    </>
  );
}
