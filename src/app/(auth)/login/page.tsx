import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";
import { DEMO_ACCOUNTS } from "@/lib/demo";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const { next, as } = await searchParams;
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  const bakery = as === "bakery" || next?.startsWith("/dashboard");
  return (
    <AuthShell
      title={bakery ? "Bakery sign in" : "Welcome back"}
      intro={bakery
        ? <>Manage your listings and today’s pickups. New to FreshSave? <Link href="/bakery/register" className="font-semibold text-ink underline underline-offset-4">Register your bakery</Link>.</>
        : <>Sign in to reserve tonight’s bakes. New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink underline underline-offset-4">Create an account</Link>.</>}
      caption="Every evening, good bread goes unsold. Get it for less."
    >
      <LoginForm portal="customer" next={next} demo={bakery ? DEMO_ACCOUNTS.bakery : [...DEMO_ACCOUNTS.customer, ...DEMO_ACCOUNTS.bakery.slice(0, 1)]} />
      <p className="mt-6 text-center text-[14px] text-stone">
        {bakery ? <Link href="/login" className="underline underline-offset-4">Customer sign in</Link> : <Link href="/login?as=bakery" className="underline underline-offset-4">Bakery owner? Sign in here</Link>}
      </p>
    </AuthShell>
  );
}
