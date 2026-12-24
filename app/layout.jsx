import { Abril_Fatface, Alfa_Slab_One, Bungee, Pacifico, Permanent_Marker, Rethink_Sans, Space_Mono } from "next/font/google";
import "./globals.css";

const rethink = Rethink_Sans({ subsets: ["latin"], display: "swap", variable: "--font-rethink" });
// Fonts merchants can print with. Not preloaded: each is fetched only when a design uses it.
const slab = Alfa_Slab_One({ subsets: ["latin"], display: "swap", weight: "400", variable: "--font-slab", preload: false });
const bungee = Bungee({ subsets: ["latin"], display: "swap", weight: "400", variable: "--font-bungee", preload: false });
const fat = Abril_Fatface({ subsets: ["latin"], display: "swap", weight: "400", variable: "--font-fat", preload: false });
const script = Pacifico({ subsets: ["latin"], display: "swap", weight: "400", variable: "--font-script", preload: false });
const marker = Permanent_Marker({ subsets: ["latin"], display: "swap", weight: "400", variable: "--font-marker", preload: false });
const mono = Space_Mono({ subsets: ["latin"], display: "swap", weight: "700", variable: "--font-mono", preload: false });

export const metadata = {
  title: { default: "Printoutly: print on demand for independent shops", template: "%s | Printoutly" },
  description: "Design products, connect your shop, and let Printoutly print, pack and ship every order.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={[rethink, slab, bungee, fat, script, marker, mono].map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
