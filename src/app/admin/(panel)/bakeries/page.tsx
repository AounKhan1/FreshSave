import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bakeries, users } from "@/db/schema";
import { formatPKT } from "@/lib/time";
import { PageHead } from "@/components/dash-shell";
import { BakeryReview } from "@/components/admin-ui";
import { Stars } from "@/components/ui";

export const metadata: Metadata = { title: "Bakeries" };
const ORDER = { pending: 0, approved: 1, suspended: 2, rejected: 3 } as const;
const BADGE: Record<string, string> = { pending: "bg-gold/15 text-gold", approved: "bg-ink text-paper", suspended: "bg-danger/10 text-danger", rejected: "bg-cream text-stone" };

export default async function AdminBakeries() {
  const now = new Date().toISOString();
  const rows = await db.select({
    b: bakeries, owner: users.name, email: users.email,
    live: sql<number>`(select count(*)::int from products p where p.bakery_id = "bakeries"."id" and p.status = 'active' and p.quantity > 0 and p.expires_at > ${now})`,
    orders: sql<number>`(select count(*)::int from orders o where o.bakery_id = "bakeries"."id")`,
  }).from(bakeries).innerJoin(users, eq(users.id, bakeries.ownerId)).orderBy(asc(bakeries.name));
  rows.sort((a, b) => ORDER[a.b.status] - ORDER[b.b.status]);
  return (
    <>
      <PageHead title="Bakeries" sub="Approve registrations, feature bakeries on the homepage, or suspend a storefront." />
      <div className="space-y-4">
        {rows.map(({ b, owner, email, live, orders }) => (
          <article key={b.id} className="panel p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="display text-2xl">{b.name}</h2>
                  <span className={`badge ${BADGE[b.status]}`}>{b.status === "pending" ? "Awaiting review" : b.status[0].toUpperCase() + b.status.slice(1)}</span>
                  {b.featured && <span className="badge bg-cream text-gold">Featured</span>}
                </div>
                <p className="mt-1 text-[14px] text-stone">{b.address}. Pickup {b.pickupStart}–{b.pickupEnd}.</p>
                <p className="text-[14px] text-stone">Owner {owner}, <a className="underline underline-offset-4" href={`mailto:${email}`}>{email}</a>, {b.phone}. Joined {formatPKT(b.createdAt, { dateStyle: "medium" })}.</p>
                {b.rejectionReason && <p className="mt-1 text-[14px] text-danger">{b.rejectionReason}</p>}
              </div>
              <div className="text-right text-[14px]">
                {b.status === "approved" && <Stars rating={b.rating} count={b.ratingCount} />}
                <div className="mt-1 num">{live} live listings, {orders} orders</div>
                {b.status === "approved" && <Link href={`/bakeries/${b.slug}`} className="text-[13px] underline underline-offset-4">Public page</Link>}
              </div>
            </div>
            <div className="mt-4 border-t border-line pt-4"><BakeryReview id={b.id} name={b.name} status={b.status} featured={b.featured} /></div>
          </article>
        ))}
      </div>
    </>
  );
}
