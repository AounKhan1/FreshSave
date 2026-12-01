"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, bakeries } from "@/db/schema";
import { createSession, destroySession, hashPassword, homeFor, verifyPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";

export type FormState = { error?: string; fields?: Record<string, string>; ok?: boolean; message?: string } | undefined;

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : null);
const phoneRe = /^(\+92|0)?3\d{2}-?\d{7}$|^0\d{2,3}-?\d{6,8}$/;

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const portal = String(fd.get("portal") ?? "customer");
  if (!email || !password) return { error: "Enter your email and password.", fields: { email } };

  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!u || !(await verifyPassword(password, u.passwordHash))) return { error: "That email and password don't match an account.", fields: { email } };
  if (u.status !== "active") return { error: "This account is suspended. Contact support@freshsave.pk.", fields: { email } };
  if (portal === "admin" && u.role !== "admin") return { error: "This sign-in is for FreshSave administrators only.", fields: { email } };
  if (portal !== "admin" && u.role === "admin") return { error: "Administrators sign in at /admin/login.", fields: { email } };

  await createSession(u.id);
  const next = safeNext(fd.get("next"));
  const nextAllowed = next && (
    (u.role === "admin" && next.startsWith("/admin")) ||
    (u.role === "bakery" && next.startsWith("/dashboard")) ||
    (u.role === "customer" && !next.startsWith("/admin") && !next.startsWith("/dashboard"))
  );
  redirect(nextAllowed ? next : homeFor(u.role));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const customerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  phone: z.string().trim().regex(phoneRe, "Enter a Pakistani mobile number, like 0300-1234567."),
  city: z.enum(["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"], { message: "Choose your city." }),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(100),
});

export async function registerCustomer(_: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const parsed = customerSchema.safeParse(raw);
  const fields = { name: raw.name ?? "", email: raw.email ?? "", phone: raw.phone ?? "", city: raw.city ?? "" };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  const exists = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email)).limit(1);
  if (exists.length) return { error: "An account with this email already exists. Sign in instead.", fields };
  const [u] = await db.insert(users).values({ name: d.name, email: d.email, phone: d.phone, city: d.city, passwordHash: await hashPassword(d.password), role: "customer" }).returning();
  await createSession(u.id);
  redirect(safeNext(fd.get("next")) ?? "/");
}

const bakerySchema = z.object({
  owner: z.string().trim().min(2, "Enter the owner's name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(100),
  bakeryName: z.string().trim().min(2, "Enter your bakery's name.").max(80),
  city: z.enum(["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"], { message: "Choose a city." }),
  area: z.string().trim().min(2, "Enter the area, like Gulberg III.").max(60),
  address: z.string().trim().min(8, "Enter the full pickup address.").max(200),
  phone: z.string().trim().regex(phoneRe, "Enter a valid Pakistani phone number."),
  pickupStart: z.string().regex(/^\d{2}:\d{2}$/, "Choose when pickup opens."),
  pickupEnd: z.string().regex(/^\d{2}:\d{2}$/, "Choose when pickup closes."),
  description: z.string().trim().max(500).optional(),
});

export async function registerBakery(_: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const { password: _pw, ...fields } = raw;
  const parsed = bakerySchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  const exists = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email)).limit(1);
  if (exists.length) return { error: "An account with this email already exists.", fields };

  let slug = slugify(d.bakeryName) || "bakery";
  const taken = await db.select({ id: bakeries.id }).from(bakeries).where(eq(bakeries.slug, slug)).limit(1);
  if (taken.length) slug = `${slug}-${Math.floor(Math.random() * 9000 + 1000)}`;

  const [u] = await db.insert(users).values({ name: d.owner, email: d.email, phone: d.phone, city: d.city, passwordHash: await hashPassword(d.password), role: "bakery" }).returning();
  await db.insert(bakeries).values({
    ownerId: u.id, name: d.bakeryName, slug, city: d.city, area: d.area, address: d.address, phone: d.phone,
    pickupStart: d.pickupStart, pickupEnd: d.pickupEnd, description: d.description ?? "", tagline: "", status: "pending",
  });
  await createSession(u.id);
  redirect("/dashboard");
}
