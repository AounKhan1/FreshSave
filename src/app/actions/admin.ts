"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bakeries, categories, products, sessions, users } from "@/db/schema";
import { assertRole } from "@/lib/auth";
import { setSetting } from "@/lib/queries";
import { restockAndCancel } from "@/lib/orders";
import { slugify } from "@/lib/format";
import type { FormState } from "./auth";

type R = { error?: string };
async function guard<T>(fn: () => Promise<T>): Promise<T | R> {
  try {
    await assertRole("admin");
    const out = await fn();
    revalidatePath("/", "layout");
    return out;
  } catch (e) { return { error: e instanceof Error ? e.message : "Something went wrong." }; }
}

export async function reviewBakery(id: number, decision: "approved" | "rejected" | "suspended", reason?: string): Promise<R> {
  return guard(async () => {
    await db.update(bakeries).set({ status: decision, rejectionReason: decision === "approved" ? null : (reason?.trim().slice(0, 300) || null) }).where(eq(bakeries.id, id));
    return {};
  });
}

export async function setFeatured(id: number, featured: boolean): Promise<R> {
  return guard(async () => { await db.update(bakeries).set({ featured }).where(eq(bakeries.id, id)); return {}; });
}

export async function setUserStatus(id: number, status: "active" | "suspended"): Promise<R> {
  return guard(async () => {
    const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!u) throw new Error("User not found.");
    if (u.role === "admin") throw new Error("Administrator accounts can't be suspended here.");
    await db.update(users).set({ status }).where(eq(users.id, id));
    if (status === "suspended") await db.delete(sessions).where(eq(sessions.userId, id));
    return {};
  });
}

export async function adminSetProductStatus(id: number, status: "active" | "hidden"): Promise<R> {
  return guard(async () => { await db.update(products).set({ status, updatedAt: new Date() }).where(and(eq(products.id, id), ne(products.status, "removed"))); return {}; });
}

export async function adminCancelOrder(id: number, reason: string): Promise<R> {
  return guard(async () => {
    const r = await restockAndCancel(id, { onlyFrom: ["pending", "confirmed", "ready"], reason: reason.trim().slice(0, 200) || "Cancelled by FreshSave support" });
    if (r.error) throw new Error(r.error);
    return {};
  });
}

export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  const name = String(fd.get("name") ?? "").trim();
  const id = Number(fd.get("id") ?? 0);
  if (name.length < 2 || name.length > 40) return { error: "Category names need 2–40 characters." };
  const res = await guard(async () => {
    const slug = slugify(name);
    const clash = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1);
    if (clash.length && clash[0].id !== id) throw new Error("A category with that name already exists.");
    if (id) await db.update(categories).set({ name, slug }).where(eq(categories.id, id));
    else {
      const all = await db.select({ sort: categories.sort }).from(categories);
      await db.insert(categories).values({ name, slug, sort: Math.max(0, ...all.map(a => a.sort)) + 1 });
    }
    return {};
  });
  return "error" in res && res.error ? { error: res.error } : { ok: true, message: id ? "Category renamed." : `“${name}” added.` };
}

export async function setCategoryActive(id: number, active: boolean): Promise<R> {
  return guard(async () => { await db.update(categories).set({ active }).where(eq(categories.id, id)); return {}; });
}

const campaignSchema = z.object({
  enabled: z.boolean(),
  percent: z.number().int().min(1, "The offer must be at least 1%.").max(50, "Keep platform offers at 50% or less."),
  minOrder: z.number().int().min(0).max(100000),
  label: z.string().trim().min(4, "Write a short label customers will see.").max(80),
});
const rulesSchema = z.object({
  minDiscount: z.number().int().min(0).max(90),
  maxHoursAhead: z.number().int().min(6, "Allow at least 6 hours.").max(168),
});

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  const c = campaignSchema.safeParse({
    enabled: fd.get("enabled") === "on", percent: Number(fd.get("percent")), minOrder: Number(fd.get("minOrder")), label: String(fd.get("label") ?? ""),
  });
  if (!c.success) return { error: c.error.issues[0].message };
  const r = rulesSchema.safeParse({ minDiscount: Number(fd.get("minDiscount")), maxHoursAhead: Number(fd.get("maxHoursAhead")) });
  if (!r.success) return { error: r.error.issues[0].message };
  const res = await guard(async () => { await setSetting("campaign", c.data); await setSetting("listing_rules", r.data); return {}; });
  return "error" in res && res.error ? { error: res.error } : { ok: true, message: "Platform settings saved." };
}
