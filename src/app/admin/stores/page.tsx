import { db } from "@/lib/db";
import { fmtDate } from "@/lib/utils";
export const metadata = { title: "Stores" };
export default async function AdminStores() {
  const stores = await db.store.findMany({ include: { user: true, _count: { select: { products: true, orders: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="page-title">Stores</h1>
      <div className="card mt-6 overflow-x-auto"><table className="tbl"><thead><tr><th>Store</th><th>Owner</th><th>Channel</th><th>Connection</th><th>Products</th><th>Orders</th><th>Created</th></tr></thead>
        <tbody>{stores.map((s) => <tr key={s.id}><td className="font-semibold">{s.channel === "POPUP" ? <a href={`/shop/${s.slug}`} target="_blank" className="underline">{s.name}</a> : s.name}</td><td>{s.user.name}<p className="text-xs text-ink-muted">{s.user.email}</p></td><td>{s.channel}</td><td><span className={`badge ${s.connected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{s.connected ? "Connected" : "Not connected"}</span></td><td>{s._count.products}</td><td>{s._count.orders}</td><td>{fmtDate(s.createdAt)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
