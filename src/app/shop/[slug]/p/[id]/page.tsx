import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import AddToCart from "@/components/AddToCart";
import ShopProductCard from "@/components/shop/ShopProductCard";
import { JsonLd, abs, pageMeta } from "@/lib/seo";
import { parse, type Color, type Design } from "@/lib/utils";

const load = cache((slug: string, id: string) => db.product.findFirst({ where: { id, status: "PUBLISHED", store: { slug } }, include: { blueprint: { include: { category: true } }, store: true } }));
const clip = (s: string, n = 155) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }): Promise<Metadata> {
  const { slug, id } = await params;
  const p = await load(slug, id);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const title = `${p.title} | ${p.store.name}`;
  const meta = pageMeta({
    title,
    description: clip(p.description || `${p.title}: a custom ${p.blueprint.title.toLowerCase()} from ${p.store.name}. $${(p.retailPrice / 100).toFixed(2)}, printed on demand and shipped to you.`),
    path: `/shop/${slug}/p/${id}`,
    image: p.blueprint.image,
  });
  return { ...meta, title: { absolute: title } };
}

export default async function ShopProduct({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const p = await load(slug, id);
  if (!p) notFound();
  const bpColors = parse<Color[]>(p.blueprint.colors, []);
  const colors = parse<string[]>(p.colors, []).map((n) => bpColors.find((c) => c.name === n) ?? { name: n, hex: "#fff" });
  const url = abs(`/shop/${slug}/p/${id}`);
  const others = await db.product.findMany({ where: { storeId: p.storeId, status: "PUBLISHED", NOT: { id: p.id } }, include: { blueprint: { include: { category: true } } }, take: 12, orderBy: { createdAt: "desc" } });
  const related = [...others.filter((o) => o.blueprint.categoryId === p.blueprint.categoryId), ...others.filter((o) => o.blueprint.categoryId !== p.blueprint.categoryId)].slice(0, 4);
  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org", "@type": "Product", name: p.title, description: p.description || p.title, sku: p.id, image: [p.blueprint.image], url,
          brand: { "@type": "Brand", name: p.store.name },
          ...(colors.length ? { color: colors.map((c) => c.name).join(", ") } : {}),
          offers: {
            "@type": "Offer", price: (p.retailPrice / 100).toFixed(2), priceCurrency: "USD", availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition", url, seller: { "@type": "Organization", name: p.store.name },
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: p.store.name, item: abs(`/shop/${slug}`) },
            { "@type": "ListItem", position: 2, name: p.title, item: url },
          ],
        }}
      />
      <AddToCart
        product={{ id: p.id, title: p.title, description: p.description, price: p.retailPrice, mockupType: p.blueprint.mockupType, design: parse<Design>(p.design, {}),
          colors, sizes: parse<string[]>(p.sizes, []), blueprintTitle: p.blueprint.title, personalizable: p.personalizable, gallery: [p.blueprint.image],
          category: p.blueprint.category.name, methods: parse<string[]>(p.blueprint.methods, []) }}
      />
      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display text-3xl font-black">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {related.map((r) => <ShopProductCard key={r.id} p={r} slug={slug} />)}
          </div>
        </section>
      )}
    </main>
  );
}
