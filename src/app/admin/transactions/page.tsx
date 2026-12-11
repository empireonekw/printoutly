import { db } from "@/lib/db";
import { fmtDate, usd } from "@/lib/utils";
export const metadata = { title: "Transactions" };
export default async function Tx() {
  const tx = await db.transaction.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 300 });
  const sum = (t: string) => tx.filter((x) => x.type === t).reduce((s, x) => s + x.amount, 0);
  return (
    <div>
      <h1 className="page-title">Transactions</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-4">{[["Top-ups", sum("TOPUP")], ["Production charges", -sum("CHARGE")], ["Refunds", sum("REFUND")], ["Adjustments", sum("ADJUSTMENT")]].map(([l, v]) => <div key={l as string} className="card p-5"><p className="text-sm text-ink-muted">{l}</p><p className="mt-1 text-2xl font-black">{usd(v as number)}</p></div>)}</div>
      <div className="card mt-6 overflow-x-auto"><table className="tbl"><thead><tr><th>Date</th><th>User</th><th>Type</th><th>Description</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{tx.map((t) => <tr key={t.id}><td>{fmtDate(t.createdAt)}</td><td>{t.user.email}</td><td><span className="badge bg-cream-dark">{t.type}</span></td><td>{t.description}</td><td className={`text-right font-semibold ${t.amount < 0 ? "text-red-600" : "text-emerald-700"}`}>{usd(t.amount)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
