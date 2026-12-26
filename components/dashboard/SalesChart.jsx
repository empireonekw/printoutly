"use client";

import { useState } from "react";
import { money } from "@/lib/format";

const ceil = (v) => {
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 10].map((m) => m * p).find((m) => m >= v);
};

/** Single series, so no legend: the heading names it. */
export default function SalesChart({ days, label = "Sales" }) {
  const [hover, setHover] = useState(null);
  const peak = Math.max(...days.map((d) => d.cents));
  const max = peak ? ceil(peak) : 10000;
  const shown = hover === null ? null : days[hover];
  return (
    <figure>
      <div className="flex gap-3">
        <div className="num flex h-52 flex-col justify-between text-right text-xs text-soft" aria-hidden="true">
          {[1, 0.5, 0].map((f) => <span key={f} className="-my-2">{money(max * f).replace(/\.00$/, "")}</span>)}
        </div>
        <div className="relative h-52 flex-1" onMouseLeave={() => setHover(null)}>
          {[0, 50, 100].map((t) => <span key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${t}%` }} />)}
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              <button key={d.label} type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setHover(i)}
                aria-label={`${d.label}: ${money(d.cents)}, ${d.orders} orders`} className="flex h-full flex-1 cursor-default items-end justify-center">
                <span className={`block w-3/5 max-w-6 rounded-t ${hover === i ? "bg-brand-dark" : "bg-brand"}`} style={{ height: d.cents ? `max(3px, ${(d.cents / max) * 100}%)` : 0 }} />
              </button>
            ))}
          </div>
          {shown && (
            <div className="pointer-events-none absolute -top-3 z-10 rounded-ctl bg-ink px-3 py-2 text-sm whitespace-nowrap text-white" style={{ left: `${((hover + 0.5) / days.length) * 100}%`, transform: `translateX(-${(hover / (days.length - 1)) * 100}%)` }}>
              <b className="num">{money(shown.cents)}</b><br />{shown.label}, {shown.orders} {shown.orders === 1 ? "order" : "orders"}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex justify-between pl-12 text-xs text-soft" aria-hidden="true">
        <span>{days[0].label}</span><span>{days[7].label}</span><span>{days.at(-1).label}</span>
      </div>
      <details className="mt-4 text-sm">
        <summary className="link w-fit">Show as table</summary>
        <table className="num mt-3 w-full max-w-sm text-left">
          <thead><tr className="border-b border-line"><th className="py-1.5">Day</th><th className="text-right">Orders</th><th className="text-right">{label}</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.label} className="border-b border-line"><td className="py-1.5">{d.label}</td><td className="text-right">{d.orders}</td><td className="text-right">{money(d.cents)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
