"use client";
import { Check, ChevronDown, Leaf, Minus, Plus, RotateCcw, ShoppingBag, Truck } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Mockup from "./Mockup";
import { useCart } from "./CartProvider";
import type { Color, Design } from "@/lib/utils";

type P = {
  id: string; title: string; description: string; price: number; mockupType: string; design: Design; colors: Color[]; sizes: string[];
  blueprintTitle: string; personalizable: boolean; gallery: string[]; category?: string; methods?: string[];
};

export default function AddToCart({ product }: { product: P }) {
  const { add } = useCart();
  const [color, setColor] = useState(product.colors[0]);
  const [size, setSize] = useState(product.sizes[Math.min(2, product.sizes.length - 1)]);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState<{ area: string } | { photo: string }>({ area: "Front side" });
  const [added, setAdded] = useState(false);
  const slug = usePathname().split("/")[2];
  const areas = Object.keys(product.design).filter((a) => product.design[a]?.length);
  const oneSize = product.sizes.length <= 1;
  const details: [string, React.ReactNode][] = [
    ["Description", <p key="d" className="whitespace-pre-line">{product.description || `${product.title}, printed on a ${product.blueprintTitle.toLowerCase()}.`}</p>],
    ["Product details", (
      <ul key="p" className="space-y-1.5">
        <li>Product: {product.blueprintTitle}</li>
        {product.methods?.length ? <li>Print method: {product.methods.join(", ")}</li> : null}
        <li>Available in {product.colors.length} {product.colors.length === 1 ? "color" : "colors"}{oneSize ? "" : ` and ${product.sizes.length} sizes`}</li>
        <li>Made to order just for you</li>
      </ul>
    )],
    ["Shipping and returns", <p key="s">Production takes 2 to 5 business days, then shipping usually takes 3 to 7 business days within the US. Free shipping on orders over $75. Misprinted or damaged items are replaced free within 30 days.</p>],
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-3xl bg-cream">
          {"photo" in view
            ? <img alt={`${product.blueprintTitle} photo`} src={view.photo} className="aspect-[400/440] w-full object-cover" />
            : <Mockup type={product.mockupType} color={color.hex} layers={product.design[view.area] ?? []} area={view.area} className="w-full" />}
        </div>
        <div className="mt-3 flex gap-3">
          {areas.map((a) => (
            <button key={a} onClick={() => setView({ area: a })} aria-label={`View ${a}`}
              className={`w-20 overflow-hidden rounded-xl bg-cream ring-2 transition ${"area" in view && view.area === a ? "ring-ink" : "ring-transparent hover:ring-ink/30"}`}>
              <Mockup type={product.mockupType} color={color.hex} layers={product.design[a]} area={a} className="w-full" />
            </button>
          ))}
          {product.gallery.map((g) => (
            <button key={g} onClick={() => setView({ photo: g })} aria-label="View product photo"
              className={`w-20 overflow-hidden rounded-xl ring-2 transition ${"photo" in view && view.photo === g ? "ring-ink" : "ring-transparent hover:ring-ink/30"}`}>
              <img alt="" src={g} className="aspect-[400/440] w-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div>
        <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
          <Link href={`/shop/${slug}`} className="hover:text-ink">Home</Link>
          {product.category && <> <span className="mx-1.5">/</span> <span>{product.category}</span></>}
        </nav>
        <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-5xl">{product.title}</h1>
        <p className="mt-2 text-ink-muted">{product.blueprintTitle}</p>
        <p className="mt-5 text-3xl font-bold">${(product.price / 100).toFixed(2)}</p>

        <div className="mt-8 border-t border-ink/10 pt-6">
          <p className="text-sm font-semibold">Color: <span className="font-normal text-ink-soft">{color.name}</span></p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {product.colors.map((c) => (
              <button key={c.name} title={c.name} aria-label={c.name} onClick={() => { setColor(c); if ("photo" in view) setView({ area: areas[0] ?? "Front side" }); }}
                className={`h-10 w-10 rounded-full border border-ink/20 transition ${c.name === color.name ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : "hover:scale-110"}`} style={{ background: c.hex }} />
            ))}
          </div>
        </div>

        {!oneSize && (
          <div className="mt-6">
            <p className="text-sm font-semibold">Size: <span className="font-normal text-ink-soft">{size}</span></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button key={s} onClick={() => setSize(s)}
                  className={`min-w-[52px] rounded-lg border px-3 py-2.5 text-sm font-medium transition ${s === size ? "border-ink bg-ink text-paper" : "border-ink/15 hover:border-ink"}`}>{s}</button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex items-stretch gap-3">
          <div className="flex items-center rounded-full border border-ink/15">
            <button onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-12 w-11 place-items-center" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
            <span className="w-6 text-center font-semibold">{qty}</span>
            <button onClick={() => setQty(Math.min(20, qty + 1))} className="grid h-12 w-11 place-items-center" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
          </div>
          <button onClick={() => { add({ productId: product.id, color: color.name, size, quantity: qty }); setAdded(true); }}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--brand)] text-base font-semibold text-white shadow-lg transition hover:opacity-90">
            <ShoppingBag className="h-5 w-5" />Add to cart
          </button>
        </div>
        {added && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-mint-light px-4 py-3 text-sm">
            <span className="flex items-center gap-2"><Check className="h-4 w-4" />Added to your cart</span>
            <Link href={`/shop/${slug}/cart`} className="font-semibold underline">View cart</Link>
          </div>
        )}

        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-cream p-4 text-center text-xs">
          {[[Truck, "Free shipping over $75"], [Leaf, "Made to order"], [RotateCcw, "Misprints replaced"]].map(([I, t]) => {
            const Icon = I as typeof Truck;
            return <div key={t as string} className="flex flex-col items-center gap-1.5"><Icon className="h-5 w-5" /><span>{t as string}</span></div>;
          })}
        </div>

        <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
          {details.map(([title, body], i) => (
            <details key={title} open={i === 0} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                {title}<ChevronDown className="h-5 w-5 transition group-open:rotate-180" />
              </summary>
              <div className="mt-3 text-sm leading-relaxed text-ink-soft">{body}</div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
