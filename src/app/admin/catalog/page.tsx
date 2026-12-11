import Link from "next/link";
import { db } from "@/lib/db";
import { saveCategory, toggleBlueprint } from "@/app/actions/admin";
import { usd } from "@/lib/utils";

export const metadata = { title: "Catalog" };
export default async function AdminCatalog() {
  const [bps, cats] = await Promise.all([
    db.blueprint.findMany({ include: { category: true, offers: true, _count: { select: { products: true } } }, orderBy: { createdAt: "asc" } }),
    db.category.findMany({ include: { _count: { select: { blueprints: true } } } }),
  ]);
  return (
    <div>
      <div className="flex items-center"><h1 className="page-title mr-auto">Catalog</h1><Link href="/admin/catalog/new" className="btn-mint">+ Add product</Link></div>
      <div className="card mt-6 overflow-x-auto">
        <table className="tbl"><thead><tr><th>Product</th><th>Category</th><th>Type</th><th>From</th><th>Providers</th><th>Used by</th><th>Status</th><th></th></tr></thead>
          <tbody>{bps.map((b) => (
            <tr key={b.id}>
              <td><div className="flex items-center gap-3">{b.image && <img alt="" src={b.image} className="h-12 w-12 rounded object-cover" />}<div><p className="font-semibold">{b.title}</p><p className="text-xs text-ink-muted">{b.brand} {b.model}</p></div></div></td>
              <td>{b.category.name}</td><td>{b.mockupType}</td><td>{b.offers.length ? usd(Math.min(...b.offers.map((o) => o.price))) : "-"}</td><td>{b.offers.length}</td><td>{b._count.products} products</td>
              <td><form action={toggleBlueprint}><input type="hidden" name="id" value={b.id} /><button className={`badge ${b.active ? "bg-emerald-100 text-emerald-800" : "bg-gray-200"}`}>{b.active ? "Active" : "Hidden"}</button></form></td>
              <td><Link href={`/admin/catalog/${b.id}`} className="btn-outline btn-sm">Edit</Link></td>
            </tr>))}</tbody></table>
      </div>
      <h2 className="mt-10 text-2xl font-black">Categories</h2>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="card overflow-x-auto"><table className="tbl"><thead><tr><th>Name</th><th>Group</th><th>Products</th></tr></thead><tbody>{cats.map((c) => <tr key={c.id}><td className="font-semibold">{c.name}</td><td>{c.group}</td><td>{c._count.blueprints}</td></tr>)}</tbody></table></div>
        <form action={saveCategory} className="card h-fit space-y-3 p-5">
          <h3 className="font-sans font-bold">New category</h3>
          <input name="name" placeholder="Name" className="input" required />
          <select name="group" className="input">{["Men", "Women", "Kids", "Accessories", "Home and Living"].map((g) => <option key={g}>{g}</option>)}</select>
          <input name="image" placeholder="Image URL" className="input" />
          <button className="btn-primary">Add category</button>
        </form>
      </div>
    </div>
  );
}
