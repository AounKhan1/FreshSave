import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "FreshSave: today's bakery surplus, discounted", template: "%s | FreshSave" },
  description: "Cakes, breads and pastries from Pakistani bakeries at up to 60% off before they expire. Reserve online, pay on pickup.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PK">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
