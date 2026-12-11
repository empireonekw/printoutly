import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import CatalogDetail from "@/components/CatalogDetail";
import { db } from "@/lib/db";
import { JsonLd, abs, pageMeta } from "@/lib/seo";
import { parse } from "@/lib/utils";

const load = cache((id: string) => db.blueprint.findFirst({ where: { id, active: true }, include: { offers: true, category: true } }));
const clip = (s: string, n = 155) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const b = await load((await params).id);
  if (!b) return { title: "Product not found", robots: { index: false } };
  const from = b.offers.length ? Math.min(...b.offers.map((o) => o.price)) / 100 : 0;
  return pageMeta({
    title: `${b.title}: Print on Demand ${b.category.name}`,
    description: clip(`Sell custom ${b.title} by ${b.brand} with print on demand. From $${from.toFixed(2)}, ${b.offers.length} print providers, fast fulfillment. ${b.description}`),
    path: `/catalog/${b.id}`,
    image: b.image,
  });
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await load(id);
  if (!b) notFound();
  const prices = b.offers.map((o) => o.price / 100);
  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org", "@type": "Product", name: b.title, description: b.description, sku: b.id,
          image: [b.image, ...parse<string[]>(b.gallery, [])].slice(0, 5), brand: { "@type": "Brand", name: b.brand }, category: b.category.name, url: abs(`/catalog/${b.id}`),
          ...(prices.length
            ? { offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2), offerCount: prices.length, availability: "https://schema.org/InStock" } }
            : {}),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
            { "@type": "ListItem", position: 2, name: "Catalog", item: abs("/catalog") },
            { "@type": "ListItem", position: 3, name: b.title, item: abs(`/catalog/${b.id}`) },
          ],
        }}
      />
      <CatalogDetail id={id} base="/catalog" startHref={(pid) => `/signup?next=${encodeURIComponent(`/editor/${id}?provider=${pid}`)}`} />
    </main>
  );
}
