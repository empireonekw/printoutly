import Link from "next/link";
import ProductThumb, { colorHex } from "@/components/ProductThumb";
import { parse, usd, type Design } from "@/lib/utils";

type P = {
  id: string; title: string; retailPrice: number; design: string; colors: string; createdAt: Date;
  blueprint: { mockupType: string; colors: string; category: { name: string } };
};

const NEW_DAYS = 14;

export default function ShopProductCard({ p, slug, badge }: { p: P; slug: string; badge?: string }) {
  const colors = parse<string[]>(p.colors, []);
  const design = parse<Design>(p.design, {});
  const back = design["Back side"]?.length ? "Back side" : null;
  const isNew = Date.now() - new Date(p.createdAt).getTime() < NEW_DAYS * 864e5;
  const label = badge ?? (isNew ? "New" : null);
  return (
    <Link href={`/shop/${slug}/p/${p.id}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl bg-cream">
        {label && <span className="absolute left-3 top-3 z-10 rounded-full bg-surface px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide shadow-sm">{label}</span>}
        <div className="transition duration-500 group-hover:scale-[1.04]">
          <ProductThumb product={p} className={`w-full ${back ? "transition-opacity duration-300 group-hover:opacity-0" : ""}`} />
          {back && <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"><ProductThumb product={p} area={back} className="w-full" /></div>}
        </div>
        <span className="absolute inset-x-3 bottom-3 translate-y-3 rounded-full bg-[var(--brand)] py-2.5 text-center text-sm font-semibold text-white opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          View product
        </span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{p.title}</p>
          <p className="text-sm text-ink-muted">{p.blueprint.category.name}</p>
        </div>
        <p className="flex-none font-semibold">{usd(p.retailPrice)}</p>
      </div>
      {colors.length > 1 && (
        <div className="mt-2 flex items-center gap-1.5">
          {colors.slice(0, 6).map((c) => <span key={c} title={c} className="h-3.5 w-3.5 rounded-full border border-ink/20" style={{ background: colorHex(p.blueprint.colors, c) }} />)}
          {colors.length > 6 && <span className="text-xs text-ink-muted">+{colors.length - 6}</span>}
        </div>
      )}
    </Link>
  );
}
