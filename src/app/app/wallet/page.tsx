import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { topUp } from "@/app/actions/seller";
import { fmtDate, usd } from "@/lib/utils";

export const metadata = { title: "Wallet" };
export default async function Wallet() {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const tx = await db.transaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <h1 className="page-title">Wallet</h1>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded-xl bg-forest p-6 text-white"><p className="text-sm text-white/70">Available balance</p><p className="mt-2 font-display text-5xl font-black">{usd(user.walletBalance)}</p><p className="mt-4 text-sm text-white/70">Production and shipping costs are charged from your balance when orders go to production.</p></div>
        <form action={topUp} className="card p-6">
          <h2 className="text-lg font-black">Add funds</h2>
          <div className="mt-3 flex flex-wrap gap-2">{[25, 50, 100, 250].map((a) => <label key={a} className="chip cursor-pointer has-[:checked]:bg-ink has-[:checked]:text-paper"><input type="radio" name="amount" value={a} className="hidden" defaultChecked={a === 50} />${a}</label>)}</div>
          <p className="mt-4 text-sm text-ink-muted">Test mode: no card is charged. Connect a payment processor (e.g. Stripe) for live payments.</p>
          <button className="btn-mint mt-4">Add funds</button>
        </form>
      </div>
      <h2 className="mt-10 text-xl font-black">Transactions</h2>
      <div className="card mt-3 overflow-x-auto">
        <table className="tbl"><thead><tr><th>Date</th><th>Type</th><th>Description</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{tx.map((t) => <tr key={t.id}><td>{fmtDate(t.createdAt)}</td><td><span className="badge bg-cream-dark">{t.type}</span></td><td>{t.description}</td><td className={`text-right font-semibold ${t.amount < 0 ? "text-red-600" : "text-emerald-700"}`}>{t.amount < 0 ? "−" : "+"}{usd(Math.abs(t.amount))}</td></tr>)}
            {!tx.length && <tr><td colSpan={4} className="py-10 text-center text-ink-muted">No transactions yet.</td></tr>}</tbody></table>
      </div>
    </div>
  );
}
