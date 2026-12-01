import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireRole, getOwnBakery } from "@/lib/auth";
import { DEFAULT_RULES, getSetting, type ListingRules } from "@/lib/queries";
import { productFormContext } from "@/lib/product-form";
import { toLocalPKT } from "@/lib/time";
import { PageHead } from "@/components/dash-shell";
import { ProductForm } from "@/components/bakery-products";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery || bakery.status !== "approved") return <PageHead title="Edit product" sub="Available once your bakery is approved." />;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [p] = await db.select().from(products).where(and(eq(products.id, id), eq(products.bakeryId, bakery.id), ne(products.status, "removed"))).limit(1);
  if (!p) notFound();
  const [{ cats, quick }, rules] = await Promise.all([productFormContext(), getSetting<ListingRules>("listing_rules", DEFAULT_RULES)]);
  const expired = p.expiresAt.getTime() <= Date.now();
  return (
    <>
      <PageHead title={expired ? `Relist ${p.name}` : `Edit ${p.name}`} sub={expired ? "This listing has expired. Set a new expiry time if it’s still good to sell." : "Changes show on the marketplace immediately."} />
      <ProductForm categories={cats} minDiscount={rules.minDiscount} quickTimes={quick}
        initial={{ id: p.id, name: p.name, description: p.description, categoryId: p.categoryId, imageUrl: p.imageUrl ?? "", originalPrice: p.originalPrice, discountPrice: p.discountPrice, quantity: p.quantity, expiresAt: expired ? (quick[0]?.value ?? "") : toLocalPKT(p.expiresAt) }} />
    </>
  );
}
