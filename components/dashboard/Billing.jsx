"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, Badge, Field, PageHeader, useToast } from "@/components/ui";
import { dayTime, money } from "@/lib/format";

const TYPE = {
  topup: ["Top-up", "green"], hold: ["Reserved", "yellow"], capture: ["Charged", "blue"],
  release: ["Released", "grey"], refund: ["Refunded", "green"], payout: ["Payout", "grey"],
};

export default function Billing({ balance, entries, waiting }) {
  const router = useRouter();
  const toast = useToast();
  const short = Math.max(0, waiting.cents - balance.available);
  const [mode, setMode] = useState("topup");
  const [amount, setAmount] = useState(short ? String(Math.max(5, Math.ceil(short / 100))) : "100");
  const [busy, setBusy] = useState(false);
  // Kept until the request succeeds, so retrying after a dropped connection cannot pay twice.
  const key = useRef(null);
  const change = (v) => { setAmount(v); key.current = null; };

  async function submit(e) {
    e.preventDefault();
    key.current ??= crypto.randomUUID();
    setBusy(true);
    try {
      const cents = Math.round(Number(amount) * 100);
      const r = await api(`payments/${mode}`, "POST", { amountCents: cents, idempotencyKey: `${mode}-${key.current}` });
      key.current = null;
      toast(mode === "topup" ? `${money(cents)} added${r.funded ? `, ${r.funded} waiting ${r.funded === 1 ? "order" : "orders"} funded` : ""}` : `${money(cents)} sent to your bank`);
      router.refresh();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
  }

  return (
    <>
      <PageHeader title="Billing" sub="Test mode: balances here are simulated and no real money moves." />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section className="num flex flex-col justify-between gap-8 rounded-tile bg-marigold p-7">
          <div>
            <p>Available to spend</p>
            <p className="text-[clamp(3rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.045em]">{money(balance.available)}</p>
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            <div><dt>Reserved for orders</dt><dd className="text-2xl font-bold">{money(balance.held)}</dd></div>
            {waiting.count > 0 && <div><dt>Needed by {waiting.count} waiting {waiting.count === 1 ? "order" : "orders"}</dt><dd className="text-2xl font-bold">{money(waiting.cents)}</dd></div>}
          </dl>
        </section>
        <form onSubmit={submit} className="panel space-y-5 p-6">
          <div className="grid grid-cols-2 rounded-ctl bg-mist p-1" role="group" aria-label="Wallet action">
            {[["topup", "Add funds"], ["payout", "Pay out"]].map(([k, label]) => (
              <button type="button" key={k} aria-pressed={mode === k} onClick={() => { setMode(k); key.current = null; }} className={`min-h-9 rounded-[5px] font-semibold ${mode === k ? "bg-white" : "text-soft hover:text-ink"}`}>{label}</button>
            ))}
          </div>
          <Field label="Amount (USD)" type="number" inputMode="decimal" step="0.01" min={mode === "topup" ? 5 : 1} max={mode === "topup" ? 10000 : undefined} required value={amount} onChange={(e) => change(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {mode === "topup"
              ? [25, 50, 100, 250].map((v) => <button type="button" key={v} className="btn btn-plain btn-sm" onClick={() => change(String(v))}>${v}</button>)
              : <button type="button" className="btn btn-plain btn-sm" disabled={!balance.available} onClick={() => change((balance.available / 100).toFixed(2))}>Everything available</button>}
          </div>
          <button className="btn btn-primary btn-lg w-full" disabled={busy}>{busy ? "One moment" : mode === "topup" ? "Add funds" : "Send payout"}</button>
        </form>
      </div>
      <section className="mt-8">
        <h2 className="mb-3 text-xl">Activity</h2>
        {entries.length ? (
          <div className="panel overflow-x-auto">
            <table className="num w-full min-w-[620px] text-left">
              <thead className="border-b border-line text-sm text-soft"><tr>{["Date", "Type", "Details"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}{["Amount", "Available", "Reserved"].map((h) => <th key={h} className="px-4 py-3 text-right font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{dayTime(e.at)}</td>
                    <td className="px-4"><Badge tone={TYPE[e.type][1]}>{TYPE[e.type][0]}</Badge></td>
                    <td className="px-4">{e.memo}</td>
                    <td className="px-4 text-right font-semibold">{money(e.amountCents)}</td>
                    <td className="px-4 text-right">{money(e.availableAfter)}</td>
                    <td className="px-4 text-right">{money(e.heldAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="rounded-tile bg-mist p-8 text-center text-soft">Top-ups, order charges and payouts will be listed here.</p>}
      </section>
    </>
  );
}
