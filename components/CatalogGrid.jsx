"use client";

import Link from "next/link";
import { useState } from "react";
import Mockup from "@/components/Mockup";
import { TEMPLATES, templateLayers } from "@/lib/design";
import { money } from "@/lib/format";
import { isDark, TILE } from "@/lib/mockups";

function Card({ item, linkFor }) {
  const [color, setColor] = useState(item.colors[0].hex);
  const fits = TEMPLATES.filter((t) => t.ink === "any" || t.ink === (isDark(color) ? "dark" : "light"));
  return (
    <article className="group">
      <Link href={linkFor === "editor" ? `/products/new?item=${item.slug}` : "/register"} className="block">
        <div className="relative rounded-tile p-4" style={{ background: TILE[item.mockup] }}>
          {/* The design follows the item, not its position, so filtering never reshuffles it. */}
          <Mockup type={item.mockup} color={color} layers={templateLayers(fits[(item.sort ?? 0) % fits.length].id)} className="w-full transition-transform duration-300 motion-safe:group-hover:scale-[1.04]" />
          {item.tags?.includes("new") && <span className="absolute top-3 left-3 rounded-[5px] bg-white px-2 py-0.5 text-[13px] font-semibold">New</span>}
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <h3 className="text-[17px] tracking-tight group-hover:underline group-hover:underline-offset-4">{item.title}</h3>
          <span className="num shrink-0">from <b>{money(item.baseCents)}</b></span>
        </div>
      </Link>
      <p className="mt-0.5 text-sm text-soft">{item.sizes.length > 1 ? `${item.sizes.length} options` : "One size"}, ships in {item.leadDays} days</p>
      <div className="mt-2 -ml-1 flex flex-wrap" role="group" aria-label={`${item.title} colors`}>
        {item.colors.map((c) => (
          <button key={c.name} onClick={() => setColor(c.hex)} aria-label={c.name} aria-pressed={c.hex === color} title={c.name} className="p-1">
            <span className={`block size-5 rounded-full border border-ink/25 ${c.hex === color ? "outline-2 outline-offset-1 outline-ink" : ""}`} style={{ background: c.hex }} />
          </button>
        ))}
      </div>
    </article>
  );
}

export default function CatalogGrid({ items, linkFor }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => <Card key={item.slug} item={item} linkFor={linkFor} />)}
    </div>
  );
}
