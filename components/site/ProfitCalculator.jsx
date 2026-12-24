"use client";

import Link from "next/link";
import { useState } from "react";
import Mockup from "@/components/Mockup";
import { Icon } from "@/components/ui";
import { templateLayers } from "@/lib/design";
import { money } from "@/lib/format";
import { TILE } from "@/lib/mockups";

const SHOW = [["tee", "race"], ["hoodie", "loud"], ["tote", "bloom"], ["mug", "tide"], ["poster", "sunday"]];

export default function ProfitCalculator({ items, startHref, signedIn }) {
  const choices = SHOW.map(([type, design]) => ({ item: items.find((i) => i.mockup === type), design })).filter((c) => c.item);
  const [at, setAt] = useState(0);
  const { item, design } = choices[at] ?? { item: items[0], design: "bloom" };
  const [price, setPrice] = useState(item.suggestedCents);
  const [sales, setSales] = useState(1);
  const cost = item.baseCents + item.shippingCents;

  const go = (step) => {
    const next = (at + step + choices.length) % choices.length;
    setAt(next);
    setPrice(choices[next].item.suggestedCents);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="relative flex flex-col rounded-tile p-5 transition-colors duration-500" style={{ background: TILE[item.mockup] }}>
        <Mockup type={item.mockup} color={item.colors[0].hex} layers={templateLayers(design)} animateKey={item.slug} label={`${item.title} with a sample design`} className="mx-auto w-full max-w-md" />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-xl font-bold">{item.title}</p>
          <div className="flex items-center gap-2">
            {choices.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous product" className="btn bg-white px-2.5 hover:bg-ink hover:text-white"><Icon name="arrow" className="rotate-180" /></button>
                <button type="button" onClick={() => go(1)} aria-label="Next product" className="btn bg-white px-2.5 hover:bg-ink hover:text-white"><Icon name="arrow" /></button>
              </>
            )}
            <Link href={signedIn ? `/products/new?item=${item.slug}` : startHref} className="btn btn-ink">Design this</Link>
          </div>
        </div>
      </div>
      <div className="num flex flex-col justify-center">
        <p className="flex justify-between border-b border-line pb-4 text-base"><span>Printing and shipping</span><b>{money(cost)}</b></p>
        <label className="mt-6 block text-base">
          <span className="flex justify-between"><span>You sell it for</span><b>{money(price)}</b></span>
          <input type="range" min={cost} max={item.suggestedCents * 2} step={50} value={price} onChange={(e) => setPrice(+e.target.value)} className="mt-3 w-full accent-brand" />
        </label>
        <label className="mt-6 block text-base">
          <span className="flex justify-between"><span>Sales a day</span><b>{sales}</b></span>
          <input type="range" min={1} max={30} value={sales} onChange={(e) => setSales(+e.target.value)} className="mt-3 w-full accent-brand" />
        </label>
        <div className="mt-8 rounded-tile bg-ink p-6 text-white">
          <p>Left for you in 30 days</p>
          <p className="mt-1 text-[clamp(2.8rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em] text-marigold">{money((price - cost) * sales * 30)}</p>
        </div>
        <p className="mt-4 text-sm text-soft">An example, not a promise. It counts one item per order, before taxes and the fees your shop platform charges.</p>
      </div>
    </div>
  );
}
