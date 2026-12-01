"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bakeries, categories, images, orders, products } from "@/db/schema";
import { assertApprovedBakery, assertRole, getOwnBakery } from "@/lib/auth";
import { DEFAULT_RULES, getSetting, type ListingRules } from "@/lib/queries";
import { fromLocalPKT } from "@/lib/time";
import { restockAndCancel } from "@/lib/orders";
import type { FormState } from "./auth";

const productSchema = z.object({
  name: z.string().trim().min(3, "Give the product a name of at least 3 characters.").max(90),
  description: z.string().trim().max(600).optional().default(""),
  categoryId: z.coerce.number({ message: "Choose a category." }).int("Choose a category.").positive("Choose a category."),
  imageUrl: z.string().trim().max(500).refine(v => v === "" || v.startsWith("/api/images/") || /^https:\/\/[^\s]+$/.test(v), "Use an uploaded photo or an https:// image link.").optional().default(""),
  originalPrice: z.coerce.number().int("Prices are in whole rupees.").min(10, "The original price must be at least Rs 10.").max(100000),
  discountPrice: z.coerce.number().int("Prices are in whole rupees.").min(1, "Enter the discounted price.").max(100000),
  quantity: z.coerce.number().int().min(0, "Quantity can't be negative.").max(500, "Quantity is limited to 500 per listing."),
  expiresAt: z.string().min(1, "Set the exact expiry date and time."),
});

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  let ctx;
  try { ctx = await assertApprovedBakery(); } catch (e) { return { error: (e as Error).message }; }
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const fields = raw;
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;

  const rules = await getSetting<ListingRules>("listing_rules", DEFAULT_RULES);
  if (d.discountPrice >= d.originalPrice) return { error: "The discounted price must be lower than the original price.", fields };
  const pct = Math.round(((d.originalPrice - d.discountPrice) / d.originalPrice) * 100);
  if (pct < rules.minDiscount) return { error: `FreshSave listings need at least ${rules.minDiscount}% off. This one is ${pct}% off.`, fields };

  const expiresAt = fromLocalPKT(d.expiresAt);
  if (!expiresAt) return { error: "Enter a valid expiry date and time.", fields };
  if (expiresAt.getTime() <= Date.now() + 15 * 60_000) return { error: "The expiry time must be at least 15 minutes from now.", fields };
  if (expiresAt.getTime() > Date.now() + rules.maxHoursAhead * 3600_000) return { error: `Listings can expire at most ${rules.maxHoursAhead} hours ahead. FreshSave is for surplus close to expiry.`, fields };

  const [cat] = await db.select().from(categories).where(and(eq(categories.id, d.categoryId), eq(categories.active, true))).limit(1);
  if (!cat) return { error: "Choose a category.", fields };

  const values = {
    name: d.name, description: d.description, categoryId: d.categoryId, imageUrl: d.imageUrl || null,
    originalPrice: d.originalPrice, discountPrice: d.discountPrice, quantity: d.quantity, expiresAt, updatedAt: new Date(),
  };
  const id = Number(raw.id);
  if (id) {
    const res = await db.update(products).set({ ...values, isDemo: false }).where(and(eq(products.id, id), eq(products.bakeryId, ctx.bakery.id))).returning({ id: products.id });
    if (!res.length) return { error: "That product wasn't found in your store.", fields };
  } else {
    await db.insert(products).values({ ...values, bakeryId: ctx.bakery.id, status: "active" });
  }
  revalidatePath("/", "layout");
  redirect(`/dashboard/products?saved=${encodeURIComponent(d.name)}`);
}

export async function setProductStatus(id: number, status: "active" | "hidden" | "removed"): Promise<{ error?: string }> {
  try {
    const { bakery } = await assertApprovedBakery();
    const res = await db.update(products).set({ status, updatedAt: new Date() }).where(and(eq(products.id, id), eq(products.bakeryId, bakery.id))).returning({ id: products.id });
    if (!res.length) return { error: "Product not found." };
  } catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/", "layout");
  return {};
}

export async function adjustQuantity(id: number, quantity: number): Promise<{ error?: string }> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 500) return { error: "Quantity must be between 0 and 500." };
  try {
    const { bakery } = await assertApprovedBakery();
    const res = await db.update(products).set({ quantity, updatedAt: new Date() }).where(and(eq(products.id, id), eq(products.bakeryId, bakery.id))).returning({ id: products.id });
    if (!res.length) return { error: "Product not found." };
  } catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/", "layout");
  return {};
}

const NEXT: Record<string, string[]> = { pending: ["confirmed"], confirmed: ["ready"], ready: ["completed"] };

export async function updateOrderStatus(orderId: number, to: "confirmed" | "ready" | "completed"): Promise<{ error?: string }> {
  try {
    const { bakery } = await assertApprovedBakery();
    const [o] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.bakeryId, bakery.id))).limit(1);
    if (!o) return { error: "Order not found." };
    if (!NEXT[o.status]?.includes(to)) return { error: `This order is ${o.status}; it can't move to ${to}.` };
    await db.update(orders).set({
      status: to, updatedAt: new Date(),
      paymentStatus: to === "completed" && o.paymentMethod === "cash" ? "paid" : o.paymentStatus,
    }).where(eq(orders.id, orderId));
  } catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/", "layout");
  return {};
}

export async function bakeryCancelOrder(orderId: number, reason: string): Promise<{ error?: string }> {
  try {
    const { bakery } = await assertApprovedBakery();
    return await restockAndCancel(orderId, { bakeryId: bakery.id, onlyFrom: ["pending", "confirmed", "ready"], reason: reason.trim().slice(0, 200) || "Cancelled by the bakery" });
  } catch (e) { return { error: (e as Error).message }; }
}

const MAX_IMAGE_BYTES = 1_500_000;
export async function uploadImage(dataUrl: string): Promise<{ url?: string; error?: string }> {
  let user;
  try { user = await assertRole("bakery"); } catch (e) { return { error: (e as Error).message }; }
  const m = dataUrl.match(/^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { error: "Upload a JPG, PNG or WebP image." };
  const buf = Buffer.from(m[3], "base64");
  if (buf.length > MAX_IMAGE_BYTES) return { error: "That image is too large. Use one under 1.5 MB." };
  const [row] = await db.insert(images).values({ ownerId: user.id, mime: m[1], data: buf }).returning({ id: images.id });
  return { url: `/api/images/${row.id}` };
}

const storeSchema = z.object({
  tagline: z.string().trim().max(90),
  description: z.string().trim().max(600),
  address: z.string().trim().min(8, "Enter the full pickup address.").max(200),
  area: z.string().trim().min(2, "Enter the area.").max(60),
  phone: z.string().trim().min(7, "Enter a phone number.").max(20),
  pickupStart: z.string().regex(/^\d{2}:\d{2}$/, "Choose when pickup opens."),
  pickupEnd: z.string().regex(/^\d{2}:\d{2}$/, "Choose when pickup closes."),
  coverImage: z.string().trim().max(500).refine(v => v === "" || v.startsWith("/api/images/") || /^https:\/\/[^\s]+$/.test(v), "Use an uploaded photo or an https:// image link."),
});

export async function saveStorefront(_: FormState, fd: FormData): Promise<FormState> {
  let user;
  try { user = await assertRole("bakery"); } catch (e) { return { error: (e as Error).message }; }
  const b = await getOwnBakery(user.id);
  if (!b) return { error: "No bakery is linked to this account." };
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const parsed = storeSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: raw };
  const d = parsed.data;
  await db.update(bakeries).set({ ...d, coverImage: d.coverImage || null }).where(eq(bakeries.id, b.id));
  revalidatePath("/", "layout");
  return { ok: true, message: "Storefront saved." };
}
