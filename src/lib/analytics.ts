import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { TZ } from "./time";

/** Daily revenue and order counts for the last `days` PKT days. bakeryId undefined = whole platform. */
export async function dailySeries(days: number, bakeryId?: number) {
  const scope = bakeryId ? sql`and o.bakery_id = ${bakeryId}` : sql``;
  const res = await db.execute<{ day: string; revenue: number; orders: number; items: number }>(sql`
    with d as (
      select generate_series((now() at time zone ${TZ})::date - ${days - 1}::int, (now() at time zone ${TZ})::date, interval '1 day')::date as day
    ),
    o as (
      select (o.created_at at time zone ${TZ})::date as day, o.total, o.id,
             (select coalesce(sum(quantity), 0) from order_items i where i.order_id = o.id) as items
      from orders o where o.status <> 'cancelled' and o.created_at > now() - (${days + 1}::int * interval '1 day') ${scope}
    )
    select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(sum(o.total), 0)::int as revenue, count(o.id)::int as orders, coalesce(sum(o.items), 0)::int as items
    from d left join o on o.day = d.day group by d.day order by d.day
  `);
  return res.rows.map(r => ({
    ...r,
    label: new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(r.day + "T00:00:00Z")),
  }));
}

export async function topProducts(days: number, bakeryId?: number, limit = 6) {
  const scope = bakeryId ? sql`and o.bakery_id = ${bakeryId}` : sql``;
  const res = await db.execute<{ name: string; qty: number; revenue: number; bakery: string }>(sql`
    select i.name, b.name as bakery, sum(i.quantity)::int as qty, sum(i.quantity * i.unit_price)::int as revenue
    from order_items i join orders o on o.id = i.order_id join bakeries b on b.id = o.bakery_id
    where o.status <> 'cancelled' and o.created_at > now() - (${days}::int * interval '1 day') ${scope}
    group by i.name, b.name order by qty desc, revenue desc limit ${limit}
  `);
  return res.rows;
}

export async function categoryMix(days: number, bakeryId?: number) {
  const scope = bakeryId ? sql`and o.bakery_id = ${bakeryId}` : sql``;
  const res = await db.execute<{ name: string; revenue: number; qty: number }>(sql`
    select c.name, sum(i.quantity * i.unit_price)::int as revenue, sum(i.quantity)::int as qty
    from order_items i join orders o on o.id = i.order_id join products p on p.id = i.product_id join categories c on c.id = p.category_id
    where o.status <> 'cancelled' and o.created_at > now() - (${days}::int * interval '1 day') ${scope}
    group by c.name order by revenue desc
  `);
  return res.rows;
}

export async function summary(days: number, bakeryId?: number) {
  const scope = bakeryId ? sql`and o.bakery_id = ${bakeryId}` : sql``;
  const res = await db.execute<{ revenue: number; orders: number; saved: number; items: number; cancelled: number; completed: number; customers: number }>(sql`
    select
      coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as revenue,
      count(*) filter (where o.status <> 'cancelled')::int as orders,
      coalesce(sum(o.original_total - o.total) filter (where o.status <> 'cancelled'), 0)::int as saved,
      coalesce((select sum(i.quantity) from order_items i join orders o2 on o2.id = i.order_id where o2.status <> 'cancelled' and o2.created_at > now() - (${days}::int * interval '1 day') ${bakeryId ? sql`and o2.bakery_id = ${bakeryId}` : sql``}), 0)::int as items,
      count(*) filter (where o.status = 'cancelled')::int as cancelled,
      count(*) filter (where o.status = 'completed')::int as completed,
      count(distinct o.customer_id)::int as customers
    from orders o where o.created_at > now() - (${days}::int * interval '1 day') ${scope}
  `);
  return res.rows[0];
}
