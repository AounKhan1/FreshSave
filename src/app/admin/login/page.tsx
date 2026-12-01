import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";
import { DEMO_ACCOUNTS } from "@/lib/demo";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  return (
    <AuthShell title="FreshSave admin" intro="Restricted to platform administrators." photo="https://images.unsplash.com/photo-1758797957671-20943209f1f5">
      <LoginForm portal="admin" next={next} demo={DEMO_ACCOUNTS.admin} />
    </AuthShell>
  );
}
