import type { Metadata } from "next";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { PageHead } from "@/components/dash-shell";
import { CategoryRow, NewCategory } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategories() {
  const now = new Date().toISOString();
  const rows = await db.select({
    c: categories,
    live: sql<number>`(select count(*)::int from products p where p.category_id = "categories"."id" and p.status = 'active' and p.quantity > 0 and p.expires_at > ${now})`,
  }).from(categories).orderBy(asc(categories.sort));
  return (
    <>
      <PageHead title="Categories" sub="Hidden categories disappear from filters and the product form, but existing listings keep them." />
      <div className="panel p-6">
        <NewCategory />
        <ul className="mt-6 divide-y divide-line border-t border-line">
          {rows.map(({ c, live }) => <CategoryRow key={c.id} id={c.id} name={c.name} active={c.active} count={live} />)}
        </ul>
      </div>
    </>
  );
}
