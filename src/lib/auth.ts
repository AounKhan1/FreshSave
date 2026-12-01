import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, bakeries, type User, type Bakery } from "@/db/schema";

export const SESSION_COOKIE = "fs_session";
const SESSION_DAYS = 14;

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = Pick<User, "id" | "email" | "name" | "phone" | "role" | "status" | "city">;

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ id: users.id, email: users.email, name: users.name, phone: users.phone, role: users.role, status: users.status, city: users.city })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const u = rows[0];
  if (!u || u.status !== "active") return null;
  return u;
});

export function homeFor(role: User["role"]) {
  return role === "admin" ? "/admin" : role === "bakery" ? "/dashboard" : "/";
}

/** For pages: redirect to login (or the user's own area) when the role does not match. */
export async function requireRole(role: User["role"], next?: string): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  if (u.role !== role) redirect(homeFor(u.role));
  return u;
}

/** For server actions: throw instead of redirecting. */
export async function assertRole(role: User["role"]): Promise<SessionUser> {
  const u = await getUser();
  if (!u || u.role !== role) throw new Error("You don't have permission to do that.");
  return u;
}

export const getOwnBakery = cache(async (userId: number): Promise<Bakery | null> => {
  const rows = await db.select().from(bakeries).where(eq(bakeries.ownerId, userId)).limit(1);
  return rows[0] ?? null;
});

/** Bakery owner with an approved storefront (for product and order actions). */
export async function assertApprovedBakery() {
  const u = await assertRole("bakery");
  const b = await getOwnBakery(u.id);
  if (!b) throw new Error("No bakery is linked to this account.");
  if (b.status !== "approved") throw new Error("Your bakery is not approved yet.");
  return { user: u, bakery: b };
}
