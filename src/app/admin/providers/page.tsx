import { db } from "@/lib/db";
import { saveProvider } from "@/app/actions/admin";
export const metadata = { title: "Print providers" };
export default async function Providers() {
  const providers = await db.printProvider.findMany({ include: { _count: { select: { offers: true, products: true } } } });
  const Row = ({ p }: { p?: (typeof providers)[number] }) => (
    <form action={saveProvider} className="grid items-center gap-2 border-b border-ink/5 px-4 py-3 md:grid-cols-[1.4fr_1.4fr_70px_70px_80px_auto_auto]">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <input name="name" defaultValue={p?.name} placeholder="Name" required className="input" />
      <input name="location" defaultValue={p?.location} placeholder="City, region" className="input" />
      <input name="country" defaultValue={p?.country} placeholder="US" className="input" />
      <input name="rating" defaultValue={p?.rating ?? 4.5} className="input" title="Rating" />
      <input name="productionDays" defaultValue={p?.productionDays ?? 2} className="input" title="Production days" />
      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="accent-ink" />Active</label>
      <button className="btn-outline btn-sm">{p ? "Save" : "Add"}</button>
      {p && <p className="text-xs text-ink-muted md:col-span-7">{p._count.offers} catalog products · {p._count.products} seller products</p>}
    </form>
  );
  return (
    <div>
      <h1 className="page-title">Print providers</h1>
      <p className="mt-1 text-ink-soft">Partners that print and ship orders. Name · location · country · rating · production days.</p>
      <div className="card mt-6">{providers.map((p) => <Row key={p.id} p={p} />)}<div className="bg-cream/60"><Row /></div></div>
    </div>
  );
}
