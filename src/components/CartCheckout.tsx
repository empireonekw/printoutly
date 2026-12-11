"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import Mockup from "./Mockup";
import { placeOrder, quoteCart } from "@/app/actions/shop";
import type { Design } from "@/lib/utils";

export type QuoteItem = { productId: string; color: string; size: string; quantity: number; title: string; price: number; hex: string; mockupType: string; design: Design };
const f = (c: number) => `$${(c / 100).toFixed(2)}`;

export default function CartCheckout({ slug, prefill }: { slug: string; prefill?: { name: string; email: string } }) {
  const { lines, set } = useCart();
  const router = useRouter();
  const [q, setQ] = useState<{ items: QuoteItem[]; subtotal: number; shipping: number } | null>(null);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => { quoteCart(slug, lines).then((r) => setQ(r as { items: QuoteItem[]; subtotal: number; shipping: number })); }, [lines, slug]);
  const upd = (i: number, qty: number) => set(qty <= 0 ? lines.filter((_, j) => j !== i) : lines.map((l, j) => (j === i ? { ...l, quantity: qty } : l)));

  if (!q) return <p className="py-20 text-center text-ink-muted">Loading cart…</p>;
  if (!q.items.length) return <div className="py-20 text-center"><p className="text-lg">Your cart is empty.</p><Link href={`/shop/${slug}`} className="btn-primary mt-4">Continue shopping</Link></div>;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
      <div className="divide-y divide-ink/10">
        {q.items.map((it, i) => (
          <div key={i} className="flex gap-4 py-4">
            <Mockup type={it.mockupType} color={it.hex} layers={it.design["Front side"] ?? []} className="h-24 w-24 flex-none rounded" />
            <div className="flex-1"><p className="font-semibold">{it.title}</p><p className="text-sm text-ink-muted">{it.color} / {it.size}</p>
              <div className="mt-2 flex items-center gap-2 text-sm"><button onClick={() => upd(i, it.quantity - 1)} className="btn-outline btn-sm">−</button>{it.quantity}<button onClick={() => upd(i, it.quantity + 1)} className="btn-outline btn-sm">+</button><button onClick={() => upd(i, 0)} className="ml-2 text-xs underline">Remove</button></div></div>
            <p className="font-semibold">{f(it.price * it.quantity)}</p>
          </div>
        ))}
      </div>
      <form className="card h-fit space-y-3 p-6" onSubmit={(e) => {
        e.preventDefault(); setErr("");
        const fd = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        start(async () => {
          const r = await placeOrder(slug, lines, { name: fd.name, email: fd.email, line1: fd.line1, city: fd.city, state: fd.state, zip: fd.zip, country: fd.country });
          if ("error" in r) setErr(r.error!); else { set([]); router.push(`/shop/${slug}/thanks?order=${encodeURIComponent(r.number!)}`); }
        });
      }}>
        <h2 className="text-lg font-black">Checkout</h2>
        <div className="grid grid-cols-2 gap-3"><input name="name" required defaultValue={prefill?.name} placeholder="Full name" className="input" /><input name="email" type="email" required defaultValue={prefill?.email} placeholder="Email" className="input" /></div>
        <input name="line1" required placeholder="Address" className="input" />
        <div className="grid grid-cols-3 gap-3"><input name="city" required placeholder="City" className="input" /><input name="state" placeholder="State" className="input" /><input name="zip" required placeholder="ZIP" className="input" /></div>
        <input name="country" defaultValue="US" className="input" />
        <div className="space-y-1 border-t border-ink/10 pt-3 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{f(q.subtotal)}</span></p>
          <p className="flex justify-between"><span>Shipping</span><span>{f(q.shipping)}</span></p>
          <p className="flex justify-between text-base font-bold"><span>Total</span><span>{f(q.subtotal + q.shipping)}</span></p>
        </div>
        <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">Test mode: no payment is taken. Connect a payment processor before going live.</p>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button disabled={pending} className="btn-primary w-full py-3 text-base">{pending ? "Placing order…" : "Place order"}</button>
      </form>
    </div>
  );
}
