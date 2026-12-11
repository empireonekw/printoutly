import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { saveBlueprint } from "@/app/actions/admin";
import { SHAPES } from "@/components/Mockup";
import { parse, type Color } from "@/lib/utils";

export default async function EditBlueprint({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [bp, cats, providers] = await Promise.all([
    isNew ? null : db.blueprint.findUnique({ where: { id }, include: { offers: true } }),
    db.category.findMany(), db.printProvider.findMany(),
  ]);
  const j = (s: string | undefined, sep = "\n") => parse<string[]>(s, []).join(sep);
  return (
    <form action={saveBlueprint} className="max-w-4xl">
      <input type="hidden" name="id" value={bp?.id ?? ""} />
      <Link href="/admin/catalog" className="btn-ghost gap-1.5"><ArrowLeft className="h-4 w-4" />Catalog</Link>
      <h1 className="page-title mt-3">{isNew ? "Add catalog product" : `Edit: ${bp?.title}`}</h1>
      <div className="card mt-6 grid gap-4 p-6 md:grid-cols-2">
        <div className="md:col-span-2"><label className="label">Title</label><input name="title" required defaultValue={bp?.title} className="input" /></div>
        <div><label className="label">Brand</label><input name="brand" required defaultValue={bp?.brand} className="input" /></div>
        <div><label className="label">Model</label><input name="model" required defaultValue={bp?.model} className="input" /></div>
        <div><label className="label">Category</label><select name="categoryId" defaultValue={bp?.categoryId} className="input">{cats.map((c) => <option key={c.id} value={c.id}>{c.group} / {c.name}</option>)}</select></div>
        <div><label className="label">Mockup type</label><select name="mockupType" defaultValue={bp?.mockupType ?? "tee"} className="input">{Object.keys(SHAPES).map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="md:col-span-2"><label className="label">Description</label><textarea name="description" rows={4} defaultValue={bp?.description} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Main image URL</label><input name="image" defaultValue={bp?.image} className="input" /></div>
        <div><label className="label">Gallery URLs (one per line)</label><textarea name="gallery" rows={3} defaultValue={j(bp?.gallery)} className="input" /></div>
        <div><label className="label">Colors (Name:#hex, one per line)</label><textarea name="colors" rows={3} defaultValue={parse<Color[]>(bp?.colors, []).map((c) => `${c.name}:${c.hex}`).join("\n")} className="input" /></div>
        <div><label className="label">Sizes (comma separated)</label><input name="sizes" defaultValue={j(bp?.sizes, ", ")} className="input" /></div>
        <div><label className="label">Print areas (comma separated)</label><input name="printAreas" defaultValue={j(bp?.printAreas, ", ") || "Front side"} className="input" /></div>
        <div><label className="label">Decoration methods</label><input name="methods" defaultValue={j(bp?.methods, ", ") || "DTG"} className="input" /></div>
        <div><label className="label">Badges</label><input name="badges" defaultValue={j(bp?.badges, ", ")} className="input" placeholder="Bestseller, Color added" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={bp?.active ?? true} className="h-4 w-4 accent-ink" /> Visible in catalog</label>
      </div>
      <div className="card mt-6 p-6">
        <h2 className="font-sans font-bold">Print provider pricing</h2><p className="text-sm text-ink-muted">Leave price empty to remove a provider from this product.</p>
        <table className="tbl mt-3"><thead><tr><th>Provider</th><th>Production price ($)</th><th>Shipping ($)</th></tr></thead>
          <tbody>{providers.map((p) => { const o = bp?.offers.find((x) => x.providerId === p.id); return (
            <tr key={p.id}><td>{p.name}<span className="text-xs text-ink-muted"> · {p.country}</span></td>
              <td><input name={`price_${p.id}`} defaultValue={o ? (o.price / 100).toFixed(2) : ""} className="input max-w-32" /></td>
              <td><input name={`ship_${p.id}`} defaultValue={o ? (o.shipping / 100).toFixed(2) : ""} className="input max-w-32" /></td></tr>); })}</tbody></table>
      </div>
      <div className="mt-6 flex justify-end gap-2"><Link href="/admin/catalog" className="btn-outline">Cancel</Link><button className="btn-primary px-8">Save</button></div>
    </form>
  );
}
