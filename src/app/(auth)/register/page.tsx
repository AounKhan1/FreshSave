import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { CustomerRegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  return (
    <AuthShell title="Create your account" intro="Reserve discounted bakes and collect them before closing." photo="https://images.unsplash.com/photo-1767065888377-e5ffb4e39645" caption="Yesterday’s sourdough makes today’s best toast.">
      <CustomerRegisterForm next={next} />
    </AuthShell>
  );
}
