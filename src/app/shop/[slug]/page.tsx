import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, Lock, Plus, RotateCcw, Search, Truck } from "lucide-react";
import { pageMeta, JsonLd, abs } from "@/lib/seo";
import { db } from "@/lib/db";
import ProductThumb from "@/components/ProductThumb";
import ShopProductCard from "@/components/shop/ShopProductCard";
import { img, parse } from "@/lib/utils";

type SP = { q?: string; cat?: string; sort?: string };

export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await db.store.findUnique({ where: { slug } });
  if (!store) return { robots: { index: false } };
  const title = `${store.name}: Shop Custom Apparel and Gifts`;
  const meta = pageMeta({ title, description: `Shop custom t-shirts, hoodies, mugs and more from ${store.name}. Every item is printed on demand and shipped to you.`, path: `/shop/${slug}` });
  const sp = await searchParams;
  // filtered and search views should not be indexed separately
  return { ...meta, title: { absolute: title }, ...(sp.q || sp.cat || sp.sort ? { robots: { index: false, follow: true } } : {}) };
}

const SORTS: [string, string][] = [["", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["name", "Name"]];

export default async function Shop({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const { q, cat, sort } = await searchParams;
  const store = await db.store.findUniqueOrThrow({ where: { slug } });
  const include = { blueprint: { include: { category: true } } } as const;
  const orderBy = sort === "price-asc" ? { retailPrice: "asc" as const } : sort === "price-desc" ? { retailPrice: "desc" as const } : sort === "name" ? { title: "asc" as const } : { createdAt: "desc" as const };
  const [all, filtered] = await Promise.all([
    db.product.findMany({ where: { storeId: store.id, status: "PUBLISHED" }, include, orderBy: { createdAt: "desc" } }),
    db.product.findMany({
      where: { storeId: store.id, status: "PUBLISHED", ...(q ? { title: { contains: q } } : {}), ...(cat ? { blueprint: { category: { slug: cat } } } : {}) },
      include, orderBy,
    }),
  ]);
  const home = `/shop/${slug}`;
  const branding = parse<{ branding?: { tagline?: string } }>(store.settings, {}).branding;

  // categories that actually have products in this store
  const catMap = new Map<string, { name: string; slug: string; image: string; count: number }>();
  for (const p of all) {
    const c = p.blueprint.category;
    const e = catMap.get(c.slug) ?? { name: c.name, slug: c.slug, image: c.image, count: 0 };
    e.count++; catMap.set(c.slug, e);
  }
  const cats = [...catMap.values()].sort((a, b) => b.count - a.count);
  const hero = all.slice(0, 3);
  const best = [...all].sort((a, b) => b.retailPrice - a.retailPrice).slice(0, 4);
  const filtering = Boolean(q || cat || sort);
  const qs = (o: Partial<SP>) => {
    const u = new URLSearchParams(Object.entries({ q, cat, sort, ...o }).filter(([, v]) => v) as [string, string][]).toString();
    return `${home}${u ? `?${u}` : ""}#shop`;
  };

  const trust = [
    { icon: Truck, title: "Free shipping", text: "On orders over $75" },
    { icon: Leaf, title: "Made to order", text: "Less waste, printed for you" },
    { icon: RotateCcw, title: "Easy returns", text: "Misprints replaced free" },
    { icon: Lock, title: "Secure checkout", text: "Your details stay safe" },
  ];
  const faq = [
    ["How long does shipping take?", "Each item is printed when you order it. Production takes 2 to 5 business days, then shipping usually takes 3 to 7 business days within the US."],
    ["Can I return my order?", "Because every item is made just for you, we don't accept returns for size or color changes. If something arrives misprinted or damaged, contact us within 30 days and we'll replace it free of charge."],
    ["How do I pick the right size?", "Our apparel follows standard unisex sizing. If you're between sizes or prefer a relaxed fit, we recommend sizing up."],
    ["How should I wash my items?", "Wash inside out in cold water and tumble dry low or hang dry. Don't iron directly on the print."],
  ];

  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
      {all.length > 0 && <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", itemListElement: all.slice(0, 20).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`${home}/p/${p.id}`), name: p.title })) }} />}

      {/* Hero */}
      <section className="relative overflow-hidden bg-cream">
        <div className="absolute -right-40 -top-40 hidden h-[520px] w-[520px] rounded-full bg-[var(--brand)] opacity-[0.07] lg:block" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-xs font-bold uppercase tracking-wider shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />New collection
            </span>
            <h1 className="mt-6 font-display text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">Wear what<br />you love.</h1>
            <p className="mt-6 max-w-md text-lg text-ink-soft">{branding?.tagline || `Original designs from ${store.name} on premium tees, hoodies, mugs and more.`}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`${home}#shop`} className="inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-7 py-3.5 font-semibold text-white shadow-lg transition hover:opacity-90">Shop the collection <ArrowRight className="h-4 w-4" /></Link>
              <Link href={`${home}#bestsellers`} className="inline-flex items-center rounded-full border border-ink/20 bg-surface px-7 py-3.5 font-semibold transition hover:border-ink">Bestsellers</Link>
            </div>
            <p className="mt-8 text-sm text-ink-muted">{all.length} {all.length === 1 ? "design" : "designs"} available · Printed and shipped on demand</p>
          </div>
          <div className="relative mx-auto h-[420px] w-full max-w-[520px] sm:h-[480px]">
            {hero[0] && (
              <Link href={`${home}/p/${hero[0].id}`} className="absolute left-1/2 top-0 z-20 w-[62%] -translate-x-1/2 overflow-hidden rounded-3xl bg-surface shadow-2xl transition hover:-translate-y-1">
                <ProductThumb product={hero[0]} className="w-full" />
              </Link>
            )}
            {hero[1] && (
              <Link href={`${home}/p/${hero[1].id}`} className="absolute bottom-0 left-0 z-10 w-[44%] -rotate-6 overflow-hidden rounded-3xl bg-surface shadow-xl transition hover:rotate-0">
                <ProductThumb product={hero[1]} className="w-full" />
              </Link>
            )}
            {hero[2] && (
              <Link href={`${home}/p/${hero[2].id}`} className="absolute bottom-6 right-0 z-10 w-[40%] rotate-6 overflow-hidden rounded-3xl bg-surface shadow-xl transition hover:rotate-0">
                <ProductThumb product={hero[2]} className="w-full" />
              </Link>
            )}
            {!hero.length && <img alt="" src={img("1489987707025-afc232f7ea0f", 1000)} className="h-full w-full rounded-3xl object-cover" />}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-ink/10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 py-8 md:grid-cols-4">
          {trust.map(({ icon: I, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-cream"><I className="h-5 w-5" /></span>
              <div><p className="text-sm font-semibold">{title}</p><p className="text-xs text-ink-muted">{text}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {cats.length > 1 && (
        <section className="mx-auto max-w-7xl px-6 pt-20">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-3xl font-black sm:text-4xl">Shop by category</h2>
            <Link href={`${home}#shop`} className="hidden items-center gap-1 text-sm font-semibold hover:underline sm:flex">View all <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {cats.slice(0, 4).map((c) => (
              <Link key={c.slug} href={`${home}?cat=${c.slug}#shop`} className="group relative aspect-[4/5] overflow-hidden rounded-2xl">
                <img alt={c.name} src={c.image} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white sm:p-5">
                  <div><p className="text-lg font-bold">{c.name}</p><p className="text-sm text-white/80">{c.count} {c.count === 1 ? "item" : "items"}</p></div>
                  <span className="hidden h-9 w-9 flex-none place-items-center rounded-full bg-surface text-ink transition group-hover:translate-x-1 sm:grid"><ArrowRight className="h-4 w-4" /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Bestsellers */}
      {best.length > 0 && !filtering && (
        <section id="bestsellers" className="mx-auto max-w-7xl scroll-mt-24 px-6 pt-20">
          <h2 className="font-display text-3xl font-black sm:text-4xl">Bestsellers</h2>
          <p className="mt-2 text-ink-soft">Customer favorites from this collection.</p>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {best.map((p, i) => <ShopProductCard key={p.id} p={p} slug={slug} badge={i === 0 ? "Bestseller" : undefined} />)}
          </div>
        </section>
      )}

      {/* Brand story */}
      <section id="about" className="mx-auto max-w-7xl scroll-mt-24 px-6 pt-24">
        <div className="grid overflow-hidden rounded-3xl bg-[var(--brand)] text-white lg:grid-cols-2">
          <div className="relative min-h-[320px]">
            <img alt="Folded printed t-shirts" src={img("1489987707025-afc232f7ea0f", 1000)} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="p-10 sm:p-14">
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">About {store.name}</p>
            <h2 className="mt-4 font-display text-3xl font-black leading-tight sm:text-4xl">Designed with care.<br />Made just for you.</h2>
            <p className="mt-5 leading-relaxed text-white/85">We create original artwork and print it on quality products only after you order. Nothing sits in a warehouse, so there&apos;s less waste and every piece is fresh off the press.</p>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/20 pt-8">
              {[["1", "Pick your design"], ["2", "We print it"], ["3", "Shipped to you"]].map(([n, t]) => (
                <div key={n}><p className="font-display text-3xl font-black">{n}</p><p className="mt-1 text-sm text-white/80">{t}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Full catalog */}
      <section id="shop" className="mx-auto max-w-7xl scroll-mt-20 px-6 pt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-black sm:text-4xl">{cat ? cats.find((c) => c.slug === cat)?.name ?? "Shop all" : q ? `Results for "${q}"` : "Shop all"}</h2>
            <p className="mt-2 text-ink-soft">{filtered.length} {filtered.length === 1 ? "product" : "products"}</p>
          </div>
          <form action={home} className="flex w-full flex-wrap gap-3 sm:w-auto">
            {cat && <input type="hidden" name="cat" value={cat} />}
            <label className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" className="w-full rounded-full border border-ink/15 bg-surface py-2.5 pl-10 pr-4 text-sm outline-none focus:border-ink" />
            </label>
            <select name="sort" defaultValue={sort ?? ""} aria-label="Sort products" className="rounded-full border border-ink/15 bg-surface px-4 py-2.5 text-sm outline-none focus:border-ink">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper">Apply</button>
          </form>
        </div>
        {cats.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={qs({ cat: "" })} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${!cat ? "border-ink bg-ink text-paper" : "border-ink/15 hover:border-ink"}`}>All</Link>
            {cats.map((c) => (
              <Link key={c.slug} href={qs({ cat: c.slug })} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${cat === c.slug ? "border-ink bg-ink text-paper" : "border-ink/15 hover:border-ink"}`}>{c.name}</Link>
            ))}
          </div>
        )}
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => <ShopProductCard key={p.id} p={p} slug={slug} />)}
        </div>
        {!filtered.length && (
          <div className="rounded-2xl bg-cream py-20 text-center">
            <p className="text-lg font-semibold">{all.length ? "No products match your search." : "New designs are coming soon."}</p>
            {filtering && <Link href={`${home}#shop`} className="mt-3 inline-block text-sm font-semibold underline">Clear filters</Link>}
          </div>
        )}
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-6 pt-24">
        <h2 className="text-center font-display text-3xl font-black sm:text-4xl">Questions? We&apos;ve got answers.</h2>
        <div className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
          {faq.map(([qq, a]) => (
            <details key={qq} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {qq}<span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-cream transition group-open:rotate-45"><Plus className="h-4 w-4" /></span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
