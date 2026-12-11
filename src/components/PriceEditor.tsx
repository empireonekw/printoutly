"use client";
import { useState } from "react";
const f = (c: number) => `$${(c / 100).toFixed(2)}`;
export default function PriceEditor({ cost, shipping, initial }: { cost: number; shipping: number; initial: number }) {
  const [price, setPrice] = useState((initial / 100).toFixed(2));
  const cents = Math.round(parseFloat(price || "0") * 100);
  const profit = cents - cost;
  const margin = cents ? Math.round((profit / cents) * 100) : 0;
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-4">
      <div><label className="label">Retail price</label><div className="flex items-center rounded-md border border-ink/15 bg-surface pl-3"><span>$</span><input name="price" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="w-full bg-transparent px-2 py-2.5 text-sm outline-none" /></div></div>
      <div><p className="label">Production cost</p><p className="py-2.5 font-semibold">{f(cost)}</p></div>
      <div><p className="label">Profit</p><p className={`py-2.5 font-semibold ${profit < 0 ? "text-red-600" : "text-emerald-700"}`}>{f(profit)}</p></div>
      <div><p className="label">Profit margin</p><p className="py-2.5 font-semibold">{margin}%</p></div>
      <p className="text-xs text-ink-muted sm:col-span-4">Shipping from {f(shipping)} is charged to your customer separately. {profit < 0 && <b className="text-red-600">Your price is below production cost.</b>}</p>
      <div className="flex flex-wrap gap-2 sm:col-span-4">{[1.4, 1.6, 2].map((m) => <button type="button" key={m} onClick={() => setPrice((Math.ceil((cost * m) / 100) - 0.01).toFixed(2))} className="chip">{Math.round((1 - 1 / m) * 100)}% margin</button>)}</div>
    </div>
  );
}
