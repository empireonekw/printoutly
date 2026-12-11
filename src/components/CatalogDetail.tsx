import { Check, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parse, usd, type Color } from "@/lib/utils";

export default async function CatalogDetail({ id, base, startHref }: { id: string; base: string; startHref: (providerId: string) => string }) {
  const b = await db.blueprint.findUnique({ where: { id }, include: { category: true, offers: { include: { provider: true }, orderBy: { price: "asc" } } } });
  if (!b) notFound();
  const colors = parse<Color[]>(b.colors, []);
  const sizes = parse<string[]>(b.sizes, []);
  const gallery = [b.image, ...parse<string[]>(b.gallery, [])];
  const methods = parse<string[]>(b.methods, []);
  const areas = parse<string[]>(b.printAreas, []);
  const best = b.offers[0];
  return (
    <div>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="overflow-hidden rounded-md bg-cream-dark"><img alt={b.title} src={gallery[0]} className="aspect-square w-full object-cover" /></div>
          <div className="mt-3 flex gap-2 overflow-x-auto">{gallery.map((g, i) => <img key={i} alt={`${b.title} photo ${i + 1}`} loading="lazy" src={g} className="h-20 w-20 flex-none rounded object-cover" />)}</div>
        </div>
        <div>
          <p className="text-sm"><Link href={base} className="underline">Catalog</Link> / {b.category.group} / {b.category.name}</p>
          <h1 className="mt-2 font-display text-4xl font-black leading-tight">{b.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{b.brand} {b.model}</p>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{b.description}</p>
          <p className="mb-2 mt-6 text-sm font-semibold">Decoration method</p>
          <div className="flex flex-wrap overflow-hidden rounded-md border border-ink/15 bg-surface">{methods.map((m, i) => <span key={m} className={`flex-1 px-4 py-2.5 text-center text-sm font-semibold ${i === 0 ? "bg-ink-soft text-paper" : ""}`}>{m}</span>)}</div>
          <div className="mt-6 rounded-lg bg-mint-light p-6">
            <p className="font-display text-xl font-black">printoutly <span className="text-sm">Choice</span></p>
            <p className="mt-2 text-sm">Get the best price and quality on every order with Printoutly Choice.</p>
            <ul className="mt-3 space-y-1 text-sm"><li className="flex items-center gap-2"><Check className="h-4 w-4 text-mint-dark" />From <b className="text-lg">{usd(best?.price ?? 0)}</b></li><li className="flex items-center gap-2"><Check className="h-4 w-4 text-mint-dark" /><b>Network of top-rated</b> providers</li><li className="flex items-center gap-2"><Check className="h-4 w-4 text-mint-dark" /><b>Fast fulfillment</b> from {usd(best?.shipping ?? 0)} shipping</li></ul>
            {best && <Link href={startHref(best.providerId)} className="btn-primary mt-5 w-full py-3">Start designing</Link>}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div className="card p-4"><p className="font-semibold">Colors · {colors.length}</p><div className="mt-2 flex flex-wrap gap-1.5">{colors.map((c) => <span key={c.name} title={c.name} className="h-5 w-5 rounded-full border border-ink/20" style={{ background: c.hex }} />)}</div></div>
            <div className="card p-4"><p className="font-semibold">Sizes · {sizes.length}</p><p className="mt-2 text-ink-soft">{sizes[0]} to {sizes[sizes.length - 1]}</p></div>
            <div className="card p-4"><p className="font-semibold">Print areas · {areas.length}</p><p className="mt-2 text-ink-soft">{areas.join(", ")}</p></div>
            <div className="card p-4"><p className="font-semibold">Production</p><p className="mt-2 text-ink-soft">{best?.provider.productionDays ?? 2} days avg.</p></div>
          </div>
        </div>
      </div>
      <h2 className="mt-14 text-3xl font-black">Select a fulfillment option</h2>
      <div className="mt-5 overflow-x-auto rounded-lg border border-ink/10 bg-surface">
        <table className="tbl">
          <thead><tr><th>Print provider</th><th>Location</th><th>Rating</th><th>Production</th><th>Price</th><th>Shipping</th><th></th></tr></thead>
          <tbody>{b.offers.map((o, i) => (
            <tr key={o.id}>
              <td className="font-semibold">{o.provider.name} {i === 0 && <span className="badge ml-2 bg-mint-light">Best price</span>}</td>
              <td>{o.provider.location}, {o.provider.country}</td><td><span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{o.provider.rating.toFixed(1)}</span></td><td>{o.provider.productionDays} days</td>
              <td><b>{usd(o.price)}</b><br /><span className="text-xs text-emerald-700">{usd(Math.round(o.price * 0.8))} with Premium</span></td><td>{usd(o.shipping)}</td>
              <td><Link href={startHref(o.providerId)} className="btn-outline btn-sm">Start designing</Link></td>
            </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
