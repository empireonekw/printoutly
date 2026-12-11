import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { publishProductDetails, updateProductDetails } from "@/app/actions/seller";
import ProductThumb from "@/components/ProductThumb";
import PriceEditor from "@/components/PriceEditor";
import { cx, parse, statusColor, statusLabel, type Design } from "@/lib/utils";

export default async function ProductDetails({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { id } = await params;
  const p = await db.product.findFirst({ where: { id, userId: user.id }, include: { blueprint: { include: { offers: true } }, provider: true, store: true } });
  if (!p) notFound();
  const offer = p.blueprint.offers.find((o) => o.providerId === p.providerId)!;
  const colors = parse<string[]>(p.colors, []);
  const sizes = parse<string[]>(p.sizes, []);
  const areas = Object.keys(parse<Design>(p.design, {})).filter((a) => parse<Design>(p.design, {})[a]?.length);
  const discount = user.plan === "PREMIUM" ? 0.8 : 1;
  return (
    <form action={updateProductDetails}>
      <input type="hidden" name="id" value={p.id} />
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/app/products" className="btn-ghost gap-1.5"><ArrowLeft className="h-4 w-4" />My products</Link>
        <span className={cx("badge", statusColor[p.status])}>{statusLabel(p.status)}</span>
        <div className="ml-auto flex gap-2">
          <Link href={`/editor/${p.blueprintId}?product=${p.id}`} className="btn-outline">Edit design</Link>
          <button className="btn-outline">Save as draft</button>
          <button formAction={publishProductDetails} className="btn-mint">Publish to {p.store.name}</button>
        </div>
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="mb-3 text-lg font-black">Mockups</h2>
          <div className="grid grid-cols-2 gap-3">
            {colors.slice(0, 4).map((c) => <div key={c} className="overflow-hidden rounded-lg"><ProductThumb product={p} color={c} /><p className="bg-surface py-1 text-center text-xs">{c}</p></div>)}
            {areas.filter((a) => a !== "Front side").map((a) => <div key={a} className="overflow-hidden rounded-lg"><ProductThumb product={p} area={a} /><p className="bg-surface py-1 text-center text-xs">{a}</p></div>)}
          </div>
        </div>
        <div className="space-y-6">
          <div className="card space-y-4 p-6">
            <h2 className="text-lg font-black">Product details</h2>
            <div><label className="label">Title</label><input name="title" defaultValue={p.title} className="input" required /></div>
            <div><label className="label">Description</label><textarea name="description" defaultValue={p.description} rows={6} className="input" /></div>
            <div><label className="label">Tags (comma separated, max 13 on Etsy)</label><input name="tags" defaultValue={p.tags} className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="personalizable" defaultChecked={p.personalizable} className="h-4 w-4 accent-ink" /> Allow buyers to personalize this product</label>
          </div>
          <div className="card p-6">
            <h2 className="text-lg font-black">Pricing</h2>
            <p className="text-sm text-ink-muted">{p.blueprint.title} · {p.provider.name} · {sizes.length} sizes × {colors.length} colors = {sizes.length * colors.length} variants</p>
            <PriceEditor cost={Math.round(offer.price * discount)} shipping={offer.shipping} initial={p.retailPrice} />
          </div>
        </div>
      </div>
    </form>
  );
}
