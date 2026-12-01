import type { Metadata } from "next";
import { requireRole, getOwnBakery } from "@/lib/auth";
import { DEFAULT_RULES, getSetting, type ListingRules } from "@/lib/queries";
import { productFormContext } from "@/lib/product-form";
import { PageHead } from "@/components/dash-shell";
import { ProductForm } from "@/components/bakery-products";

export const metadata: Metadata = { title: "Add a product" };

export default async function NewProduct() {
  const user = await requireRole("bakery");
  const bakery = await getOwnBakery(user.id);
  if (!bakery || bakery.status !== "approved") return <PageHead title="Add a product" sub="You can list products once your bakery is approved." />;
  const [{ cats, quick }, rules] = await Promise.all([productFormContext(), getSetting<ListingRules>("listing_rules", DEFAULT_RULES)]);
  return (
    <>
      <PageHead title="Add a product" sub="It goes live as soon as you publish, and comes down automatically at its expiry time." />
      <ProductForm categories={cats} minDiscount={rules.minDiscount} quickTimes={quick}
        initial={{ name: "", description: "", categoryId: "", imageUrl: "", originalPrice: "", discountPrice: "", quantity: "", expiresAt: quick[1]?.value ?? quick[0]?.value ?? "" }} />
    </>
  );
}
