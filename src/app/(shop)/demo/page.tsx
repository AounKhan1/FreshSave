import type { Metadata } from "next";
import Link from "next/link";
import { DEMO_ACCOUNTS } from "@/lib/demo";

export const metadata: Metadata = { title: "Demo accounts" };

export default function DemoPage() {
  const sections = [
    { title: "Customers", where: "/login", items: DEMO_ACCOUNTS.customer, note: "Browse, reserve, pay (cash or simulated card), cancel, favourites and order history." },
    { title: "Bakery owners", where: "/login?as=bakery", items: DEMO_ACCOUNTS.bakery, note: "Products, inventory, incoming orders, status updates and sales analytics. Crust & Crumb is waiting for admin approval." },
    { title: "Administrator", where: "/admin/login", items: DEMO_ACCOUNTS.admin, note: "Approvals, customers, bakeries, products, categories, orders, platform offers and reports." },
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 md:px-8">
      <h1 className="display text-4xl md:text-5xl">Demo accounts</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-stone">Everything here is wired to a real database. Use these accounts to walk through each role. Seeded listings renew automatically after they expire, so there is always something to buy.</p>
      <div className="mt-10 space-y-8">
        {sections.map(s => (
          <section key={s.title} className="panel p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="display text-2xl">{s.title}</h2>
              <Link href={s.where} className="text-[15px] font-semibold underline underline-offset-4">Sign in page</Link>
            </div>
            <p className="mt-1 text-[14px] text-stone">{s.note}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead className="text-[13px] text-stone"><tr><th className="py-2 pr-4 font-medium">Account</th><th className="py-2 pr-4 font-medium">Email</th><th className="py-2 font-medium">Password</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {s.items.map(a => (
                    <tr key={a.email}><td className="py-2.5 pr-4">{a.label}</td><td className="py-2.5 pr-4 num">{a.email}</td><td className="py-2.5 num">{a.password}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
