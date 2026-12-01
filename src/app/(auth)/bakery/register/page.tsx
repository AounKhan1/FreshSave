import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { BakeryRegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "List your bakery" };

export default async function BakeryRegisterPage() {
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  return (
    <AuthShell
      title="List your bakery on FreshSave"
      intro={<>Sell today’s surplus to customers nearby instead of throwing it away. Already registered? <Link href="/login?as=bakery" className="font-semibold text-ink underline underline-offset-4">Sign in</Link>.</>}
      photo="https://images.unsplash.com/photo-1568254183919-78a4f43a2877"
      caption="List it at 5 pm. Hand it over by 10."
    >
      <BakeryRegisterForm />
    </AuthShell>
  );
}
