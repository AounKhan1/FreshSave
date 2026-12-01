import type { Metadata } from "next";
import Link from "next/link";
import { getOwnBakery, requireRole } from "@/lib/auth";
import { PageHead } from "@/components/dash-shell";
import { StorefrontForm } from "@/components/storefront-form";

export const metadata: Metadata = { title: "Storefront" };

export default async function StorefrontPage() {
  const user = await requireRole("bakery");
  const b = await getOwnBakery(user.id);
  if (!b) return <PageHead title="Storefront" sub="No bakery is linked to this account." />;
  return (
    <>
      <PageHead title="Storefront" sub="What customers see on your bakery page."
        action={b.status === "approved" ? <Link href={`/bakeries/${b.slug}`} className="btn-light">View public page</Link> : undefined} />
      <StorefrontForm initial={{ tagline: b.tagline, description: b.description, address: b.address, area: b.area, phone: b.phone, pickupStart: b.pickupStart, pickupEnd: b.pickupEnd, coverImage: b.coverImage ?? "" }} />
    </>
  );
}
