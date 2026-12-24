import Link from "next/link";
import CatalogGrid from "@/components/CatalogGrid";
import Mockup from "@/components/Mockup";
import Hero from "@/components/site/Hero";
import Margin from "@/components/site/Margin";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import StartSteps from "@/components/site/StartSteps";
import WorldMap from "@/components/site/WorldMap";
import { hasSession } from "@/lib/auth";
import { getPublicCatalog } from "@/lib/publicCatalog";
import { templateLayers } from "@/lib/design";

const STEPS = [
  ["A customer buys", "The order arrives from your Shopify, Etsy or WooCommerce shop within seconds.", "#cfe0f5"],
  ["We reserve the cost", "Printing and shipping are set aside in your wallet. Nothing is spent yet, and you can still cancel.", "#fbe6a6"],
  ["You approve, we print", "The reserved amount is charged when the order goes to production. Turn on auto-produce to skip this step.", "#f9d7d3"],
  ["It ships as yours", "Packed under your shop name, with tracking on the order the moment it leaves.", "#cde4d9"],
];

export default async function Home() {
  // No user lookup here: this page must load even when the database does not.
  const [user, items] = await Promise.all([hasSession(), getPublicCatalog()]);
  return (
    <>
      <SiteHeader signedIn={user} />
      <main>
        <Hero startHref={user ? "/products/new" : "/register"} />
        {items.length > 0 && (
          <section id="catalog" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8">
            <h2 className="mb-3 text-[clamp(2rem,4vw,3.2rem)]">Blanks worth putting your name on</h2>
            <p className="mb-8 max-w-[58ch] text-lg text-soft">Prices include printing. Pick a color to see it, or open one to start a design.</p>
            <CatalogGrid items={[...items].sort((a, b) => Number(Boolean(b.tags?.includes("pick"))) - Number(Boolean(a.tags?.includes("pick")))).slice(0, 8)} linkFor={user ? "editor" : "register"} />
            <Link href="/browse" className="btn btn-ink btn-lg mt-10">See all {items.length} products</Link>
          </section>
        )}
        {items.length > 0 && <StartSteps items={items} startHref={user ? "/products/new" : "/register"} />}
        <section id="how" className="scroll-mt-20 bg-mist py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 className="mb-10 max-w-[18ch] text-[clamp(2rem,4vw,3.2rem)]">What happens after someone clicks buy</h2>
            <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {STEPS.map(([title, text, bg]) => (
                <li key={title} className="flex flex-col rounded-tile p-6 xl:min-h-72" style={{ background: bg }}>
                  <h3 className="text-2xl">{title}</h3>
                  <p className="mt-3 xl:mt-auto xl:pt-10">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <WorldMap items={items} />
        {items.length > 0 && (
          <section id="pricing" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8">
            <h2 className="mb-3 text-[clamp(2rem,4vw,3.2rem)]">Free to use. You set the margin.</h2>
            <p className="mb-8 max-w-[58ch] text-lg text-soft">There is no subscription. You pay for the item and its shipping when an order comes in, and keep the rest.</p>
            <Margin items={items} />
          </section>
        )}
        <section className="overflow-hidden bg-brand text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 pt-16 sm:px-8 md:grid-cols-2 md:pt-0">
            <div className="md:py-20">
              <h2 className="text-[clamp(2.2rem,5vw,4rem)] font-extrabold">Your first product takes a few minutes.</h2>
              <Link href={user ? "/products/new" : "/register"} className="btn btn-lg mt-7 bg-marigold text-ink hover:bg-white">Start designing</Link>
            </div>
            <Mockup type="tee" color="#f2b632" layers={templateLayers("race")} className="-mb-16 w-full max-w-md justify-self-center" />
          </div>
        </section>
      </main>
      <SiteFooter items={items} signedIn={user} banner={false} />
    </>
  );
}
