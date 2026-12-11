import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, activeStore } from "@/lib/auth";
import { createManualOrder } from "@/app/actions/seller";
import ProductThumb from "@/components/ProductThumb";
import { parse, usd } from "@/lib/utils";

export const metadata = { title: "Create order" };

export default async function NewOrder({ searchParams }: { searchParams: Promise<{ product?: string; sample?: string }> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { store } = await activeStore(user.id);
  const sp = await searchParams;
  const products = await db.product.findMany({ where: { userId: user.id, storeId: store?.id, status: { not: "REMOVED" } }, include: { blueprint: { include: { offers: true } } } });
  const p = products.find((x) => x.id === sp.product);
  const ship = parse<Record<string, Record<string, string>>>(store?.settings, {}).shipFrom ?? {};
  return (
    <div>
      <Link href="/app/orders" className="btn-ghost gap-1.5"><ArrowLeft className="h-4 w-4" />Orders</Link>
      <h1 className="page-title mt-3">{sp.sample ? "Order a sample" : "Create order"}</h1>
      <p className="mt-1 text-ink-soft">Create a manual order or order a sample of your own product. You only pay production + shipping from your wallet.</p>
      <h2 className="mt-8 text-lg font-black">1. Choose a product</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {products.map((x) => (
          <Link key={x.id} href={`?product=${x.id}${sp.sample ? "&sample=1" : ""}`} className={`overflow-hidden rounded-lg border-2 bg-surface ${x.id === p?.id ? "border-ink" : "border-transparent"}`}>
            <ProductThumb product={x} /><p className="truncate p-2 text-xs font-semibold">{x.title}</p>
          </Link>
        ))}
        {!products.length && <p className="col-span-full text-sm text-ink-muted">You don&apos;t have products yet. <Link href="/app/catalog" className="underline">Create one</Link>.</p>}
      </div>
      {p && (
        <form action={createManualOrder} className="mt-8 grid gap-6 lg:grid-cols-2">
          <input type="hidden" name="productId" value={p.id} />
          <div className="card space-y-4 p-6">
            <h2 className="text-lg font-black">2. Variant</h2>
            <div className="grid grid-cols-3 gap-3">
              <div><label className="label">Color</label><select name="color" className="input">{parse<string[]>(p.colors, []).map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label className="label">Size</label><select name="size" className="input">{parse<string[]>(p.sizes, []).map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label className="label">Quantity</label><input name="quantity" type="number" min={1} defaultValue={1} className="input" /></div>
            </div>
            <p className="text-sm text-ink-muted">Production cost {usd(p.blueprint.offers.find((o) => o.providerId === p.providerId)?.price ?? 0)} per item</p>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sample" defaultChecked={!!sp.sample} className="h-4 w-4 accent-ink" /> This is a sample order (no retail charge)</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sendNow" defaultChecked className="h-4 w-4 accent-ink" /> Send to production immediately (charges wallet)</label>
          </div>
          <div className="card space-y-3 p-6">
            <h2 className="text-lg font-black">3. Shipping address</h2>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Full name</label><input name="name" required defaultValue={sp.sample ? user.name : ""} className="input" /></div>
              <div><label className="label">Email</label><input name="email" type="email" defaultValue={sp.sample ? user.email : ""} className="input" /></div>
            </div>
            <div><label className="label">Address</label><input name="line1" required defaultValue={sp.sample ? ship.address : ""} className="input" /></div>
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-2"><label className="label">City</label><input name="city" required defaultValue={sp.sample ? ship.city : ""} className="input" /></div>
              <div><label className="label">State</label><input name="state" defaultValue={sp.sample ? ship.state : ""} className="input" /></div>
              <div><label className="label">ZIP</label><input name="zip" required defaultValue={sp.sample ? ship.zip : ""} className="input" /></div>
            </div>
            <div><label className="label">Country</label><input name="country" defaultValue="US" className="input" /></div>
            <button className="btn-mint w-full py-3">Place order</button>
          </div>
        </form>
      )}
    </div>
  );
}
