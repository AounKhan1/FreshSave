import "server-only";
import { and, asc, desc, eq, gt, gte, ilike, lte, or, sql, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, categories, products, settings, favourites } from "@/db/schema";
import { windowBounds, type ExpiryWindow } from "./time";

/** A product is purchasable when it's active, in stock, not expired, and its bakery is approved. */
export const liveProduct = (now = new Date()) =>
  and(
    eq(products.status, "active"),
    gt(products.quantity, 0),
    gt(products.expiresAt, now),
    eq(bakeries.status, "approved"),
  )!;

export const productCardFields = {
  id: products.id,
  name: products.name,
  imageUrl: products.imageUrl,
  originalPrice: products.originalPrice,
  discountPrice: products.discountPrice,
  quantity: products.quantity,
  expiresAt: products.expiresAt,
  soldCount: products.soldCount,
  bakeryId: bakeries.id,
  bakeryName: bakeries.name,
  bakerySlug: bakeries.slug,
  bakeryArea: bakeries.area,
  bakeryCity: bakeries.city,
  categoryName: categories.name,
  categorySlug: categories.slug,
};

export type ProductCardData = {
  id: number; name: string; imageUrl: string | null; originalPrice: number; discountPrice: number;
  quantity: number; expiresAt: Date; soldCount: number; bakeryId: number; bakeryName: string;
  bakerySlug: string; bakeryArea: string; bakeryCity: string; categoryName: string; categorySlug: string;
};

const pctExpr = sql<number>`round(100.0 * (${products.originalPrice} - ${products.discountPrice}) / nullif(${products.originalPrice}, 0))`;

export type ProductFilters = {
  q?: string;
  bakery?: string[];
  category?: string[];
  window?: ExpiryWindow;
  minPrice?: number;
  maxPrice?: number;
  minDiscount?: number;
  city?: string;
  sort?: "expiry" | "discount" | "price" | "popular";
  limit?: number;
};

export async function listProducts(f: ProductFilters = {}): Promise<ProductCardData[]> {
  const now = new Date();
  const conds: SQL[] = [liveProduct(now)];
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, "")}%`;
    conds.push(or(ilike(products.name, like), ilike(products.description, like), ilike(bakeries.name, like), ilike(categories.name, like))!);
  }
  if (f.bakery?.length) conds.push(inArray(bakeries.slug, f.bakery));
  if (f.category?.length) conds.push(inArray(categories.slug, f.category));
  if (f.window) {
    const { from, to } = windowBounds(f.window, now);
    conds.push(gt(products.expiresAt, from), lte(products.expiresAt, to));
  }
  if (f.minPrice != null) conds.push(gte(products.discountPrice, f.minPrice));
  if (f.maxPrice != null) conds.push(lte(products.discountPrice, f.maxPrice));
  if (f.minDiscount) conds.push(gte(pctExpr, f.minDiscount));
  if (f.city) conds.push(eq(bakeries.city, f.city));

  const order =
    f.sort === "discount" ? [desc(pctExpr), asc(products.expiresAt)] :
    f.sort === "price" ? [asc(products.discountPrice)] :
    f.sort === "popular" ? [desc(products.soldCount), asc(products.expiresAt)] :
    [asc(products.expiresAt)];

  return db
    .select(productCardFields)
    .from(products)
    .innerJoin(bakeries, eq(bakeries.id, products.bakeryId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(...conds))
    .orderBy(...order)
    .limit(f.limit ?? 120);
}

export async function getActiveCategories() {
  return db.select().from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sort));
}

export async function getApprovedBakeries() {
  const now = new Date();
  return db
    .select({
      id: bakeries.id, name: bakeries.name, slug: bakeries.slug, tagline: bakeries.tagline, city: bakeries.city,
      area: bakeries.area, coverImage: bakeries.coverImage, rating: bakeries.rating, ratingCount: bakeries.ratingCount,
      featured: bakeries.featured, pickupStart: bakeries.pickupStart, pickupEnd: bakeries.pickupEnd,
      liveCount: sql<number>`(select count(*)::int from products p where p.bakery_id = "bakeries"."id" and p.status = 'active' and p.quantity > 0 and p.expires_at > ${now.toISOString()})`,
    })
    .from(bakeries)
    .where(eq(bakeries.status, "approved"))
    .orderBy(desc(bakeries.featured), asc(bakeries.name));
}

export async function getCities() {
  const rows = await db.selectDistinct({ city: bakeries.city }).from(bakeries).where(eq(bakeries.status, "approved")).orderBy(asc(bakeries.city));
  return rows.map(r => r.city);
}

export async function getFavouriteIds(userId: number | undefined) {
  if (!userId) return new Set<number>();
  const rows = await db.select({ id: favourites.productId }).from(favourites).where(eq(favourites.userId, userId));
  return new Set(rows.map(r => r.id));
}

/* ---------- platform settings ---------- */
export type Campaign = { enabled: boolean; percent: number; minOrder: number; label: string };
export type ListingRules = { minDiscount: number; maxHoursAhead: number };

export const DEFAULT_CAMPAIGN: Campaign = { enabled: false, percent: 10, minOrder: 1500, label: "Weekend rescue: extra 10% off" };
export const DEFAULT_RULES: ListingRules = { minDiscount: 20, maxHoursAhead: 48 };

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const r = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return r[0] ? ({ ...fallback, ...(r[0].value as object) } as T) : fallback;
}

export async function setSetting(key: string, value: unknown) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}

export function campaignDiscount(c: Campaign, subtotal: number) {
  if (!c.enabled || subtotal < c.minOrder) return 0;
  return Math.round((subtotal * c.percent) / 100);
}

/**
 * Demo inventory renewal. Seeded demo listings carry is_demo = true. Once their expiry passes,
 * they are re-listed with a fresh expiry 2–36 hours ahead so the demo marketplace never runs dry.
 * Runs at most every 10 minutes, triggered by marketplace page views. Products bakeries create are never touched.
 */
export async function renewDemoInventory() {
  const last = await getSetting<{ at: number }>("demo_renewed_at", { at: 0 });
  if (Date.now() - last.at < 10 * 60_000) return;
  await setSetting("demo_renewed_at", { at: Date.now() });
  await db.execute(sql`
    update ${products} set
      expires_at = now() + (interval '1 hour' * (2 + floor(random() * 34))) + (interval '1 minute' * floor(random() * 60)),
      quantity = 3 + floor(random() * 10)::int,
      updated_at = now()
    where is_demo = true and status = 'active' and (expires_at <= now() or quantity = 0)
  `);
}
