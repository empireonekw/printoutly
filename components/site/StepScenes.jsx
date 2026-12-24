import { Printed } from "@/components/site/Parts";
import { Icon } from "@/components/ui";
import { money } from "@/lib/format";
import { byMockup, TILE } from "@/lib/mockups";

const frame = "relative aspect-[4/3] overflow-hidden";

export function SelectScene({ items }) {
  return (
    <div className={`${frame} flex items-center justify-center gap-[3%] bg-[#a9cbe8]`} aria-hidden="true">
      {["phone", "tote", "tee"].map((type, i) => {
        const item = byMockup(items, type);
        return (
          <div key={type} className={`w-[46%] shrink-0 rounded-tile border-2 bg-white p-[2.5%] ${i === 1 ? "border-ink" : "border-transparent"}`}>
            <div className="rounded-ctl p-2" style={{ background: TILE[type] }}><Printed type={type} color={item.colors[0].hex} /></div>
            <p className="mt-2 truncate font-bold">{item.title}</p>
            <p className="num text-sm text-soft">from {money(item.baseCents)}</p>
          </div>
        );
      })}
    </div>
  );
}

export function CreateScene() {
  return (
    <div className={`${frame} flex items-center justify-between bg-[#f7b5bf]`} aria-hidden="true">
      <div className="grid gap-1 rounded-r-tile bg-white p-2">
        {["shirt", "text", "shapes", "image", "grid"].map((n) => <span key={n} className={`rounded-ctl p-2 sm:p-2.5 ${n === "shapes" ? "bg-ink text-white" : ""}`}><Icon name={n} /></span>)}
      </div>
      <Printed type="tote" color="#f1e9d8" design="tide" showArea className="h-[94%]" />
      <div className="grid gap-2.5 rounded-l-tile bg-white p-3">
        {["#f1e9d8", "#24252a", "#24523f", "#eeb4bd", "#a9cbe8"].map((c, i) => <span key={c} className={`size-6 rounded-full border border-ink/25 sm:size-7 ${i === 0 ? "outline-2 outline-offset-2 outline-ink" : ""}`} style={{ background: c }} />)}
      </div>
    </div>
  );
}

export function PublishScene({ items }) {
  const item = byMockup(items, "tote");
  return (
    <div className={`${frame} bg-[#9fd0ba]`} aria-hidden="true">
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" fill="none" stroke="#1b1b18" strokeWidth="1.6" strokeDasharray="5 5">
        <g className="route-flow"><path d="M130 72C175 72 165 150 210 150" /><path d="M130 150H210" /><path d="M130 228C175 228 165 150 210 150" /></g>
      </svg>
      <div className="absolute inset-y-0 left-[6%] flex w-[31%] flex-col justify-center gap-[8%]">
        {["Shopify", "Etsy", "WooCommerce"].map((n) => <span key={n} className="grid h-[18%] place-items-center rounded-ctl bg-white text-xs font-bold sm:text-base">{n}</span>)}
      </div>
      <div className="absolute top-1/2 right-[6%] w-[42%] -translate-y-1/2 rounded-tile border-2 border-ink bg-white p-[2.5%]">
        <div className="rounded-ctl p-2" style={{ background: TILE.tote }}><Printed type="tote" color="#f1e9d8" design="tide" /></div>
        <p className="mt-2 truncate font-bold">Slow Tide Tote</p>
        <p className="num text-sm text-soft">{money(item.suggestedCents)}</p>
      </div>
    </div>
  );
}

export function OrderScene({ items }) {
  const item = byMockup(items, "tote");
  return (
    <div className={`${frame} flex items-center justify-center gap-[4%] bg-[#f7c948] px-[6%]`} aria-hidden="true">
      <div className="w-[44%] rounded-tile bg-white p-[3%]">
        <div className="rounded-ctl p-2" style={{ background: TILE.tote }}><Printed type="tote" color="#f1e9d8" design="tide" /></div>
        <p className="mt-2 text-sm text-soft">You keep</p>
        <p className="num text-2xl font-extrabold text-brand-dark sm:text-3xl">{money(item.suggestedCents - item.baseCents - item.shippingCents)}</p>
      </div>
      <ul className="flex-1 space-y-[9%] rounded-tile bg-white p-[5%] text-sm sm:text-base">
        {["Order received", "In production", "Shipped", "Delivered"].map((t, i) => (
          <li key={t} className={`flex items-center gap-2.5 ${i < 2 ? "font-bold" : "text-soft"}`}>
            <span className={`grid size-6 shrink-0 place-items-center rounded-full ${i < 2 ? "bg-brand text-white" : "border-2 border-line"}`}>{i < 2 && <Icon name="check" size={14} />}</span>{t}
          </li>
        ))}
      </ul>
    </div>
  );
}
