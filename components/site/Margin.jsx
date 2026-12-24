"use client";

import { useState } from "react";
import { money } from "@/lib/format";

export default function Margin({ items }) {
  const [slug, setSlug] = useState(items[0].slug);
  const item = items.find((i) => i.slug === slug);
  const [price, setPrice] = useState(items[0].suggestedCents);
  const [units, setUnits] = useState(40);
  const cost = item.baseCents + item.shippingCents;
  const profit = price - cost;
  const max = item.suggestedCents * 2;

  return (
    <div className="grid overflow-hidden rounded-tile border border-ink lg:grid-cols-2">
      <div className="space-y-7 p-6 sm:p-9">
        <label className="block">
          <span className="mb-1.5 block font-semibold">Product</span>
          <select className="field" value={slug} onChange={(e) => { setSlug(e.target.value); setPrice(items.find((i) => i.slug === e.target.value).suggestedCents); }}>
            {items.map((i) => <option key={i.slug} value={i.slug}>{i.title}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="flex justify-between font-semibold"><span>Your price</span><span className="num">{money(price)}</span></span>
          <input type="range" min={cost} max={max} step={50} value={price} onChange={(e) => setPrice(+e.target.value)} className="mt-3 w-full accent-brand" />
        </label>
        <label className="block">
          <span className="flex justify-between font-semibold"><span>Orders a month</span><span className="num">{units}</span></span>
          <input type="range" min={1} max={300} value={units} onChange={(e) => setUnits(+e.target.value)} className="mt-3 w-full accent-brand" />
        </label>
      </div>
      <dl className="num flex flex-col justify-between gap-6 bg-ink p-6 text-white sm:p-9">
        <div className="space-y-2.5">
          {[["Customer pays you", price], ["Printing and product", -item.baseCents], ["Shipping", -item.shippingCents]].map(([k, v]) => (
            <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{money(v)}</dd></div>
          ))}
          <div className="flex justify-between border-t border-white/40 pt-2.5 font-bold"><dt>You keep, per order</dt><dd>{money(profit)}</dd></div>
        </div>
        <div>
          <dt>Each month</dt>
          <dd className="text-[clamp(2.8rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em] text-marigold">{money(profit * units)}</dd>
        </div>
      </dl>
    </div>
  );
}
