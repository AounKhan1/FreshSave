import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getUser();
  if (!user || user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const d = Number(new URL(req.url).searchParams.get("days"));
  const days = [7, 14, 30, 90].includes(d) ? d : 30;
  const res = await db.execute<Record<string, string | number>>(sql`
    select o.code, to_char(o.created_at at time zone 'Asia/Karachi', 'YYYY-MM-DD HH24:MI') as placed_pkt, b.name as bakery, u.name as customer,
           o.status, o.payment_method, o.payment_status, o.original_total, o.subtotal, o.platform_discount, o.total
    from orders o join bakeries b on b.id = o.bakery_id join users u on u.id = o.customer_id
    where o.created_at > now() - (${days}::int * interval '1 day') order by o.created_at desc
  `);
  const cols = ["code", "placed_pkt", "bakery", "customer", "status", "payment_method", "payment_status", "original_total", "subtotal", "platform_discount", "total"];
  const esc = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"` : s; };
  const csv = [cols.join(","), ...res.rows.map(r => cols.map(c => esc(r[c])).join(","))].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="freshsave-orders-${days}d.csv"` } });
}
