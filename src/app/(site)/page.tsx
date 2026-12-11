import { CircleCheck, TrendingUp } from "lucide-react";
import { JsonLd, pageMeta, SITE_NAME, SITE_URL } from "@/lib/seo";
import Link from "next/link";
import { db } from "@/lib/db";
import { img, usd } from "@/lib/utils";

const TITLE = "Printoutly: Print on Demand Products for Etsy and Shopify";
export const metadata = { ...pageMeta({ title: TITLE, description: "Design custom t-shirts, hoodies, mugs and wall art in minutes. Sell on Etsy, Shopify or your own free store. We print and ship every order. No inventory, no upfront costs.", path: "/" }), title: { absolute: TITLE } };

export default async function Home() {
  const [cats, bestsellers] = await Promise.all([
    db.category.findMany({ where: { NOT: { slug: "imported" } }, take: 8 }),
    db.blueprint.findMany({ where: { active: true, badges: { contains: "Bestseller" } }, take: 4, include: { offers: true } }),
  ]);
  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, description: "Print on demand platform for custom products." },
        { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` },
          potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/catalog?q={search_term_string}`, "query-input": "required name=search_term_string" } },
      ] }} />
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="badge bg-mint-light text-ink">100% free to use · 900+ products</span>
          <h1 className="mt-5 font-display text-5xl font-black uppercase leading-[0.92] sm:text-7xl">Create and sell custom products</h1>
          <p className="mt-6 max-w-lg text-lg text-ink-soft">Design t-shirts, hoodies, mugs and wall art in minutes. Publish to Etsy or your own pop-up store. We print, pack and ship every order for you.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-mint px-7 py-3.5 text-base">Start selling</Link>
            <Link href="/catalog" className="btn-outline px-7 py-3.5 text-base">Browse catalog</Link>
          </div>
          <ul className="mt-8 grid max-w-md grid-cols-2 gap-3 text-sm text-ink-soft">
            {["No upfront costs", "No minimum orders", "Global print network", "Etsy integration"].map((t) => <li key={t} className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-mint-dark" />{t}</li>)}
          </ul>
        </div>
        <div className="relative h-[520px]">
          <img alt="Model wearing a custom t-shirt" src={img("1503342217505-b0a15ec3261c", 900)} className="absolute right-0 top-0 h-[400px] w-[62%] rounded-2xl object-cover shadow-xl" />
          <img alt="Custom ceramic mug" src={img("1514228742587-6b1558fcca3d", 600)} className="absolute bottom-0 left-0 h-60 w-[45%] rounded-2xl object-cover shadow-xl" />
          <img alt="Custom hoodie" src={img("1556821840-3a63f95609a7", 600)} className="absolute bottom-6 right-[30%] h-52 w-[34%] rounded-2xl border-4 border-cream object-cover shadow-xl" />
          <div className="absolute left-6 top-10 rounded-xl bg-surface p-4 shadow-lg">
            <p className="text-xs text-ink-muted">You earned</p><p className="font-display text-2xl font-black">+ $1,284.50</p><p className="flex items-center gap-1 text-xs text-emerald-700"><TrendingUp className="h-3.5 w-3.5" />38% this month</p>
          </div>
        </div>
      </section>

      <section id="how" className="bg-surface py-20">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center font-display text-4xl font-black uppercase">How it works</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[["1", "Create", "Pick from hundreds of blank products and add your designs with our easy editor.", "1576566588028-4147f3842f27"],
              ["2", "Sell", "Publish to Etsy or your free Printoutly pop-up store and set your own retail prices.", "1607083206869-4c7672e72a8a"],
              ["3", "We fulfill", "Orders are routed to a print provider who prints and ships straight to your customer.", "1562157873-818bc0726f68"]].map(([n, t, d, p]) => (
              <div key={n} className="overflow-hidden rounded-xl bg-cream">
                <img alt="" src={img(p, 700)} className="h-56 w-full object-cover" />
                <div className="p-6"><span className="grid h-9 w-9 place-items-center rounded-full bg-ink font-bold text-paper">{n}</span><h3 className="mt-4 text-2xl font-black">{t}</h3><p className="mt-2 text-ink-soft">{d}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex items-end justify-between"><h2 className="font-display text-4xl font-black uppercase">Popular categories</h2><Link href="/catalog" className="font-semibold underline">See all</Link></div>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {cats.map((c) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`} className="group overflow-hidden rounded-xl bg-surface">
              <img alt={c.name} src={c.image} className="aspect-square w-full object-cover transition group-hover:scale-105" />
              <p className="p-4 text-center font-semibold">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6">
        <h2 className="font-display text-4xl font-black uppercase">Bestsellers</h2>
        <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {bestsellers.map((b) => (
            <Link key={b.id} href="/signup" className="group">
              <div className="relative overflow-hidden rounded-lg bg-surface"><img alt={b.title} src={b.image} className="aspect-square w-full object-cover transition group-hover:scale-105" /><span className="badge absolute bottom-3 left-3 bg-[#ffc89a]">Bestseller</span></div>
              <h3 className="mt-3 font-sans text-base font-semibold">{b.title}</h3>
              <p className="text-sm text-ink-muted">By {b.brand}</p>
              <p className="mt-1 text-sm font-semibold">From {usd(Math.min(...b.offers.map((o) => o.price)))}</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="integrations" className="mx-auto mt-24 max-w-7xl px-6">
        <div className="grid items-center gap-10 overflow-hidden rounded-2xl bg-[#174a6b] text-white lg:grid-cols-2">
          <div className="p-10 lg:p-14">
            <h2 className="font-display text-4xl font-black uppercase leading-none">Sell globally,<br />fulfill locally</h2>
            <p className="mt-4 max-w-md text-white/80">Connect your Etsy shop in one click, or launch a free pop-up store. Orders sync automatically and go to the print provider closest to your customer.</p>
            <div className="mt-6 flex flex-wrap gap-2">{["Etsy", "Pop-up store", "Manual orders", "CSV import", "API"].map((t) => <span key={t} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">{t}</span>)}</div>
            <Link href="/signup" className="btn-mint mt-8">Connect your store</Link>
          </div>
          <img alt="" src={img("1524758631624-e2822e304c36", 1000)} className="h-full min-h-80 w-full object-cover" />
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-4xl px-6 text-center">
        <h2 className="font-display text-5xl font-black uppercase leading-none">Start earning for free</h2>
        <p className="mt-4 text-lg text-ink-soft">Join creators who turn their ideas into products, with no inventory needed.</p>
        <Link href="/signup" className="btn-mint mt-8 px-8 py-4 text-base">Get started</Link>
      </section>
    </main>
  );
}
