"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bakeries, favourites, orderItems, orders, products } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { campaignDiscount, DEFAULT_CAMPAIGN, getSetting, type Campaign } from "@/lib/queries";
import { orderCode } from "@/lib/format";
import { restockAndCancel } from "@/lib/orders";

export async function toggleFavourite(productId: number): Promise<{ favourite?: boolean; error?: string }> {
  const u = await getUser();
  if (!u || u.role !== "customer") return { error: "Sign in with a customer account to save favourites." };
  const existing = await db.select().from(favourites).where(and(eq(favourites.userId, u.id), eq(favourites.productId, productId))).limit(1);
  if (existing.length) {
    await db.delete(favourites).where(and(eq(favourites.userId, u.id), eq(favourites.productId, productId)));
    revalidatePath("/favourites");
    return { favourite: false };
  }
  await db.insert(favourites).values({ userId: u.id, productId }).onConflictDoNothing();
  revalidatePath("/favourites");
  return { favourite: true };
}

/* ---------- cart validation (used by cart page to refresh prices/stock) ---------- */
export type LiveInfo = { productId: number; available: number; price: number; originalPrice: number; expiresAt: string; ok: boolean; reason?: string };

export async function checkCart(ids: number[]): Promise<LiveInfo[]> {
  if (!ids.length) return [];
  const rows = await db
    .select({ id: products.id, quantity: products.quantity, price: products.discountPrice, original: products.originalPrice, expiresAt: products.expiresAt, status: products.status, bakeryStatus: bakeries.status })
    .from(products).innerJoin(bakeries, eq(bakeries.id, products.bakeryId))
    .where(inArray(products.id, ids.slice(0, 100)));
  const now = new Date();
  return ids.map(id => {
    const r = rows.find(x => x.id === id);
    if (!r) return { productId: id, available: 0, price: 0, originalPrice: 0, expiresAt: now.toISOString(), ok: false, reason: "No longer listed" };
    const reason =
      r.status !== "active" || r.bakeryStatus !== "approved" ? "No longer listed" :
      r.expiresAt <= now ? "Expired" :
      r.quantity <= 0 ? "Sold out" : undefined;
    return { productId: id, available: Math.max(0, r.quantity), price: r.price, originalPrice: r.original, expiresAt: r.expiresAt.toISOString(), ok: !reason, reason };
  });
}

/* ---------- checkout ---------- */
const checkoutSchema = z.object({
  lines: z.array(z.object({ productId: z.number().int().positive(), qty: z.number().int().min(1).max(50) })).min(1, "Your cart is empty.").max(60),
  name: z.string().trim().min(2, "Enter the name for pickup.").max(80),
  phone: z.string().trim().regex(/^(\+92|0)?3\d{2}-?\s?\d{7}$/, "Enter a Pakistani mobile number, like 0300-1234567."),
  note: z.string().trim().max(300).optional(),
  payment: z.enum(["cash", "card"]),
  card: z.object({ number: z.string(), expiry: z.string(), cvc: z.string(), holder: z.string() }).optional(),
});

export type CheckoutResult =
  | { ok: true; codes: string[] }
  | { ok: false; error: string; field?: string; problems?: { productId: number; reason: string; available: number }[] };

function luhn(num: string) {
  let sum = 0, dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return sum % 10 === 0;
}

function simulateCard(card: z.infer<typeof checkoutSchema>["card"]): { ok: true; ref: string } | { ok: false; error: string; field: string } {
  if (!card) return { ok: false, error: "Enter your card details.", field: "card-number" };
  const number = card.number.replace(/\D/g, "");
  if (number.length < 13 || number.length > 19 || !luhn(number)) return { ok: false, error: "That card number isn't valid. Check the digits and try again.", field: "card-number" };
  const m = card.expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m) return { ok: false, error: "Enter the expiry as MM/YY.", field: "card-expiry" };
  const month = Number(m[1]), year = 2000 + Number(m[2]);
  const endOfMonth = new Date(Date.UTC(year, month, 1));
  if (month < 1 || month > 12 || endOfMonth <= new Date()) return { ok: false, error: "This card has expired.", field: "card-expiry" };
  if (!/^\d{3,4}$/.test(card.cvc)) return { ok: false, error: "Enter the 3-digit security code.", field: "card-cvc" };
  if (card.holder.trim().length < 2) return { ok: false, error: "Enter the name on the card.", field: "card-holder" };
  if (number === "4000000000000002") return { ok: false, error: "Payment declined by the simulated bank. Try another card or pay cash on pickup.", field: "card-number" };
  return { ok: true, ref: `SIM-${Math.floor(100000 + Math.random() * 900000)}` };
}

class CheckoutError extends Error {
  constructor(public problems: { productId: number; reason: string; available: number }[]) { super("stock"); }
}

export async function placeOrder(input: unknown): Promise<CheckoutResult> {
  const u = await getUser();
  if (!u) return { ok: false, error: "Sign in to place your order." };
  if (u.role !== "customer") return { ok: false, error: "Only customer accounts can place orders." };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const d = parsed.data;

  // merge duplicate lines
  const want = new Map<number, number>();
  for (const l of d.lines) want.set(l.productId, (want.get(l.productId) ?? 0) + l.qty);

  let paymentRef: string | null = null;
  if (d.payment === "card") {
    const r = simulateCard(d.card);
    if (!r.ok) return { ok: false, error: r.error, field: r.field };
    paymentRef = r.ref;
  }

  const campaign = await getSetting<Campaign>("campaign", DEFAULT_CAMPAIGN);

  try {
    const codes = await db.transaction(async tx => {
      const ids = [...want.keys()];
      // lock the rows so concurrent checkouts can't oversell
      const rows = await tx.execute<{ id: number; bakery_id: number; name: string; image_url: string | null; discount_price: number; original_price: number; quantity: number; expires_at: Date; status: string; bakery_status: string }>(sql`
        select p.id, p.bakery_id, p.name, p.image_url, p.discount_price, p.original_price, p.quantity, p.expires_at, p.status, b.status as bakery_status
        from products p join bakeries b on b.id = p.bakery_id
        where p.id in (${sql.join(ids.map(i => sql`${i}`), sql`, `)})
        for update of p
      `);
      const now = new Date();
      const problems: { productId: number; reason: string; available: number }[] = [];
      for (const id of ids) {
        const r = rows.rows.find(x => x.id === id);
        const q = want.get(id)!;
        if (!r || r.status !== "active" || r.bakery_status !== "approved") problems.push({ productId: id, reason: "No longer listed", available: 0 });
        else if (new Date(r.expires_at) <= now) problems.push({ productId: id, reason: "Expired", available: 0 });
        else if (r.quantity < q) problems.push({ productId: id, reason: r.quantity === 0 ? "Sold out" : `Only ${r.quantity} left`, available: r.quantity });
      }
      if (problems.length) throw new CheckoutError(problems);

      const byBakery = new Map<number, typeof rows.rows>();
      for (const r of rows.rows) byBakery.set(r.bakery_id, [...(byBakery.get(r.bakery_id) ?? []), r]);

      const cartSubtotal = rows.rows.reduce((s, r) => s + r.discount_price * want.get(r.id)!, 0);
      const totalCampaign = campaignDiscount(campaign, cartSubtotal);

      const created: string[] = [];
      let allocated = 0;
      const groups = [...byBakery.entries()];
      for (const [gi, [bakeryId, items]] of groups.entries()) {
        const subtotal = items.reduce((s, r) => s + r.discount_price * want.get(r.id)!, 0);
        const originalTotal = items.reduce((s, r) => s + r.original_price * want.get(r.id)!, 0);
        const share = gi === groups.length - 1 ? totalCampaign - allocated : Math.round((totalCampaign * subtotal) / cartSubtotal);
        allocated += share;
        const code = orderCode();
        const [o] = await tx.insert(orders).values({
          code, customerId: u.id, bakeryId, status: "pending", paymentMethod: d.payment,
          paymentStatus: d.payment === "card" ? "paid" : "unpaid", paymentRef,
          subtotal, originalTotal, platformDiscount: share, total: subtotal - share,
          pickupName: d.name, pickupPhone: d.phone, note: d.note || null,
        }).returning();
        await tx.insert(orderItems).values(items.map(r => ({
          orderId: o.id, productId: r.id, name: r.name, imageUrl: r.image_url, unitPrice: r.discount_price, originalPrice: r.original_price, quantity: want.get(r.id)!,
        })));
        for (const r of items) {
          const q = want.get(r.id)!;
          await tx.execute(sql`update products set quantity = quantity - ${q}, sold_count = sold_count + ${q}, updated_at = now() where id = ${r.id}`);
        }
        created.push(code);
      }
      return created;
    });
    revalidatePath("/", "layout");
    return { ok: true, codes };
  } catch (e) {
    if (e instanceof CheckoutError) {
      return { ok: false, error: "Some items changed while you were checking out. Review your cart and try again.", problems: e.problems };
    }
    console.error(e);
    return { ok: false, error: "We couldn't place your order. Nothing was charged. Please try again." };
  }
}

export async function cancelOrder(orderId: number): Promise<{ error?: string }> {
  const u = await getUser();
  if (!u || u.role !== "customer") return { error: "Sign in to manage your orders." };
  return restockAndCancel(orderId, { customerId: u.id, onlyFrom: ["pending"], reason: "Cancelled by customer" });
}

