import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { MobileTabBar, ShopFooter, ShopHeader } from "@/components/shop-chrome";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <>
      <Suspense><ShopHeader user={user} /></Suspense>
      <main className="min-h-[60vh] pb-20 md:pb-0">{children}</main>
      <ShopFooter />
      <MobileTabBar signedIn={!!user} />
    </>
  );
}
