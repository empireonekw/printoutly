import type { Metadata, Viewport } from "next";
import { Archivo, DM_Sans } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const display = Archivo({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-display" });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });

const description = "Design custom t-shirts, hoodies, mugs, posters and more, then sell them on Etsy, Shopify or your own free store. Printoutly prints and ships every order. No inventory, no upfront costs.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Printoutly: Print on Demand Products for Etsy and Shopify", template: `%s | ${SITE_NAME}` },
  description,
  applicationName: SITE_NAME,
  keywords: ["print on demand", "custom t-shirts", "dropshipping", "Etsy print on demand", "Shopify print on demand", "custom merch", "POD"],
  openGraph: { type: "website", siteName: SITE_NAME, title: "Printoutly: Print on Demand", description, url: "/", locale: "en_US" },
  twitter: { card: "summary_large_image", title: "Printoutly: Print on Demand", description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f4f3ee" }, { media: "(prefers-color-scheme: dark)", color: "#101411" }],
  width: "device-width", initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
