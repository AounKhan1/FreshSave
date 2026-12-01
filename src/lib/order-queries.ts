import "server-only";
import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, orderItems, orders, users } from "@/db/schema";

export type OrderWithItems = Awaited<ReturnType<typeof getOrders>>[number];

export async function getOrders(where: SQL | undefined, limit = 100) {
  const rows = await db
    .select({
      o: orders,
      bakeryName: bakeries.name, bakerySlug: bakeries.slug, bakeryAddress: bakeries.address, bakeryPhone: bakeries.phone,
      pickupStart: bakeries.pickupStart, pickupEnd: bakeries.pickupEnd,
      customerName: users.name, customerEmail: users.email,
    })
    .from(orders)
    .innerJoin(bakeries, eq(bakeries.id, orders.bakeryId))
    .innerJoin(users, eq(users.id, orders.customerId))
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(limit);
  if (!rows.length) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map(r => r.o.id)));
  return rows.map(r => ({ ...r, items: items.filter(i => i.orderId === r.o.id) }));
}

export const customerOrders = (customerId: number, codes?: string[]) =>
  getOrders(codes?.length ? and(eq(orders.customerId, customerId), inArray(orders.code, codes)) : eq(orders.customerId, customerId));
