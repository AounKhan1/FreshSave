import "server-only";
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";

/** Shared by customer, bakery and admin cancellation: returns stock to the shelf if the listing is still live. */
export async function restockAndCancel(
  orderId: number,
  opts: { customerId?: number; bakeryId?: number; onlyFrom: string[]; reason: string },
): Promise<{ error?: string }> {
  try {
    await db.transaction(async tx => {
      const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
      if (!o) throw new Error("Order not found.");
      if (opts.customerId && o.customerId !== opts.customerId) throw new Error("Order not found.");
      if (opts.bakeryId && o.bakeryId !== opts.bakeryId) throw new Error("Order not found.");
      if (!opts.onlyFrom.includes(o.status)) throw new Error(o.status === "cancelled" ? "This order is already cancelled." : "This order can no longer be cancelled.");
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
      for (const it of items) {
        if (it.productId) await tx.execute(sql`update products set quantity = quantity + ${it.quantity}, sold_count = greatest(0, sold_count - ${it.quantity}) where id = ${it.productId}`);
      }
      await tx.update(orders).set({
        status: "cancelled", cancelReason: opts.reason, updatedAt: new Date(),
        paymentStatus: o.paymentStatus === "paid" && o.paymentMethod === "card" ? "refunded" : o.paymentStatus,
      }).where(eq(orders.id, orderId));
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not cancel the order." };
  }
  revalidatePath("/", "layout");
  return {};
}
