import type { Metadata } from "next";
import { DEFAULT_CAMPAIGN, DEFAULT_RULES, getSetting, type Campaign, type ListingRules } from "@/lib/queries";
import { PageHead } from "@/components/dash-shell";
import { SettingsForm } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Offers & rules" };

export default async function AdminSettings() {
  const [campaign, rules] = await Promise.all([getSetting<Campaign>("campaign", DEFAULT_CAMPAIGN), getSetting<ListingRules>("listing_rules", DEFAULT_RULES)]);
  return (
    <>
      <PageHead title="Offers & rules" sub="Platform-wide discounts and the rules every listing must follow." />
      <div className="max-w-3xl"><SettingsForm campaign={campaign} rules={rules} /></div>
    </>
  );
}
