import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { usd } from "@/lib/utils";
import BarChart from "@/components/BarChart";

export const metadata = { title: "Insights" };
export default async function Insights() {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const orders = await db.order.findMany({ where: { sellerId: user.id, status: { not: "CANCELED" } }, include: { items: { include: { product: true } } } });
  const days = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 86400000); return d.toISOString().slice(0, 10); });
  const series = days.map((d) => ({ label: d.slice(5), value: orders.filter((o) => o.createdAt.toISOString().slice(0, 10) === d).reduce((s, o) => s + o.retailTotal, 0) / 100 }));
  const byProduct = new Map<string, { title: string; qty: number; revenue: number }>();
  orders.forEach((o) => o.items.forEach((i) => { const e = byProduct.get(i.productId) ?? { title: i.product.title, qty: 0, revenue: 0 }; e.qty += i.quantity; e.revenue += i.retailPrice * i.quantity; byProduct.set(i.productId, e); }));
  const top = [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const revenue = orders.reduce((s, o) => s + o.retailTotal, 0), cost = orders.reduce((s, o) => s + o.productionCost + o.shippingCost, 0);
  return (
    <div>
      <h1 className="page-title">Insights</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-4">{[["Revenue", usd(revenue)], ["Costs", usd(cost)], ["Profit", usd(revenue - cost)], ["Orders", String(orders.length)]].map(([l, v]) => <div key={l} className="card p-5"><p className="text-sm text-ink-muted">{l}</p><p className="mt-1 font-display text-3xl font-black">{v}</p></div>)}</div>
      <div className="card mt-6 p-6"><h2 className="font-sans font-bold">Revenue, last 14 days</h2><BarChart data={series} prefix="$" /></div>
      <div className="card mt-6 p-6"><h2 className="font-sans font-bold">Top products</h2>
        <table className="tbl mt-2"><thead><tr><th>Product</th><th>Units</th><th className="text-right">Revenue</th></tr></thead><tbody>{top.map((t) => <tr key={t.title}><td>{t.title}</td><td>{t.qty}</td><td className="text-right">{usd(t.revenue)}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
