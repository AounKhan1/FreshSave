import type { ProductCardData } from "./queries";
import type { CardProduct } from "@/components/product-card";

export const toCard = (p: ProductCardData): CardProduct => ({
  id: p.id, name: p.name, imageUrl: p.imageUrl, originalPrice: p.originalPrice, discountPrice: p.discountPrice,
  quantity: p.quantity, expiresAt: new Date(p.expiresAt).toISOString(), bakeryId: p.bakeryId, bakeryName: p.bakeryName,
  bakerySlug: p.bakerySlug, bakeryArea: p.bakeryArea, bakeryCity: p.bakeryCity, categoryName: p.categoryName,
});
