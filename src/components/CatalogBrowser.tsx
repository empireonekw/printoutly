import { Check, Globe, Heart, Search } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { parse, usd, cx, type Color } from "@/lib/utils";

const GROUPS = ["For you", "Men", "Women", "Kids", "Accessories", "Home and Living"];

export default async function CatalogBrowser({ base, group = "For you", category, q, premium = false }: { base: string; group?: string; category?: string; q?: string; premium?: boolean }) {
  const cats = await db.category.findMany({ where: group !== "For you" ? { group } : { NOT: { slug: "imported" } } });
  const where: Record<string, unknown> = { active: true };
  if (category) where.category = { slug: category };
  else if (group !== "For you") where.category = { group };
  if (q) where.OR = [{ title: { contains: q } }, { brand: { contains: q } }, { model: { contains: q } }];
  const bps = await db.blueprint.findMany({ where, include: { offers: true, category: true }, orderBy: { createdAt: "asc" } });
  const qs = (p: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 border-b border-ink/10 pb-3">
        {GROUPS.map((g) => (
          <Link key={g} href={`${base}${qs({ group: g === "For you" ? undefined : g })}`} className={cx("rounded-md px-3 py-2 text-sm", g === group ? "bg-cream-dark font-semibold" : "hover:bg-cream-dark")}>{g}</Link>
        ))}
        <span className="ml-auto flex items-center gap-1.5 text-sm font-semibold"><Globe className="h-4 w-4" />USA | USD</span>
      </div>
      <form action={base} className="mt-4">
        {group !== "For you" && <input type="hidden" name="group" value={group} />}
        <div className="flex items-center gap-2 rounded-md border border-ink/10 bg-cream-dark/60 px-3">
          <Search className="h-4 w-4 flex-none text-ink-muted" /><input name="q" defaultValue={q} placeholder="What are you looking for?" className="w-full bg-transparent py-3 text-sm outline-none" />
        </div>
      </form>
      {!q && !category && (
        <>
          <h2 className="mt-10 text-2xl font-black">{group === "For you" ? "Explore our best for Etsy" : group}</h2>
          <p className="text-sm text-ink-soft">Here are some of the most popular product categories in our catalog.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {cats.map((c) => (
              <Link key={c.id} href={`${base}${qs({ category: c.slug })}`} className="group overflow-hidden rounded-md border border-ink/10 bg-surface">
                <div className="aspect-[4/3.4] overflow-hidden bg-cream-dark">{c.image && <img alt={c.name} src={c.image} className="h-full w-full object-cover transition group-hover:scale-105" />}</div>
                <p className="bg-cream py-4 text-center text-sm font-semibold">{c.name}</p>
              </Link>
            ))}
          </div>
          <div className="relative mt-10 overflow-hidden rounded-lg bg-[#2f6bc4] px-8 py-10 text-white">
            <h3 className="font-display text-4xl font-black">More ways to fill a wall</h3>
            <p className="mt-2 max-w-md text-white/85">Posters, framed canvas, pillows and more: new sizes and finishes to choose from.</p>
            <Link href={`${base}${qs({ group: "Home and Living" })}`} className="btn mt-5 bg-surface text-ink">Explore the wall art</Link>
            <img alt="" src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=700&q=80&auto=format&fit=crop" className="absolute right-0 top-0 hidden h-full w-[40%] object-cover md:block" />
          </div>
        </>
      )}
      <div className="mt-10 flex items-end justify-between">
        <h2 className="text-2xl font-black">{category ? cats.find((c) => c.slug === category)?.name ?? bps[0]?.category.name ?? "Products" : q ? `Results for “${q}”` : "Bestsellers & picks"}</h2>
        <span className="text-sm text-ink-muted">{bps.length} products</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
        {bps.map((b) => {
          const min = Math.min(...b.offers.map((o) => o.price));
          const colors = parse<Color[]>(b.colors, []);
          const badges = parse<string[]>(b.badges, []);
          return (
            <Link key={b.id} href={`${base}/${b.id}`} className="group">
              <div className="relative overflow-hidden rounded-md bg-cream-dark">
                <img alt={b.title} src={b.image} className="aspect-square w-full object-cover transition group-hover:scale-105" />
                <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded bg-surface"><Heart className="h-4 w-4" /></span>
                <div className="absolute bottom-3 left-3 flex gap-1">{badges.map((x) => <span key={x} className={cx("badge", x === "Bestseller" ? "bg-[#ffc89a] text-forest" : "bg-surface")}>{x}</span>)}</div>
              </div>
              <h3 className="mt-3 font-sans text-[15px] font-semibold leading-snug">{b.title}</h3>
              <p className="text-sm text-ink-muted">By {b.brand} · {b.model}</p>
              <p className="mt-1 text-sm font-semibold">From {usd(min)}</p>
              <p className="text-xs text-emerald-700">From {usd(Math.round(min * 0.8))} with Premium{premium ? <Check className="ml-1 inline h-3 w-3" /> : null}</p>
              <p className="mt-1 text-xs text-ink-muted">{parse<string[]>(b.sizes, []).length} sizes · {colors.length} colors · {b.offers.length} print providers</p>
            </Link>
          );
        })}
        {!bps.length && <p className="col-span-full py-16 text-center text-ink-muted">No products match your search.</p>}
      </div>
    </div>
  );
}
