"use client";

import { useState } from "react";
import { Field, Modal } from "@/components/ui";
import { money } from "@/lib/format";
import { Table } from "./Parts";
import { useAct } from "./useAct";

const PRICES = [["baseCents", "Production"], ["shippingCents", "Shipping"], ["suggestedCents", "Suggested price"]];

export default function CatalogPrices({ items }) {
  const { act, busy } = useAct();
  const [editing, setEditing] = useState(null);
  async function save(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = Object.fromEntries(PRICES.map(([k]) => [k, Math.round(Number(f.get(k)) * 100)]));
    if (await act(`catalog/${editing._id}`, "PATCH", body, `${editing.title} prices saved`)) setEditing(null);
  }
  return (
    <>
      <Table head={[["Item"], ["Category"], ["Colors", true], ["Sizes", true], ...PRICES.map(([, l]) => [l, true]), [""]]} min="min-w-[860px]" empty={!items.length && "The catalog is empty. Run npm run seed on the server."}>
        {items.map((i) => (
          <tr key={i._id} className="hover:bg-mist">
            <td className="font-semibold">{i.title}</td><td>{i.category}</td>
            <td className="text-right">{i.colors.length}</td><td className="text-right">{i.sizes.length}</td>
            {PRICES.map(([k]) => <td key={k} className="text-right">{money(i[k])}</td>)}
            <td className="text-right"><button className="btn btn-plain btn-sm" onClick={() => setEditing(i)} aria-label={`Edit prices of ${i.title}`}>Edit</button></td>
          </tr>
        ))}
      </Table>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `${editing.title} prices` : ""}>
        {editing && (
          <form className="space-y-4" onSubmit={save}>
            {PRICES.map(([k, label]) => <Field key={k} label={`${label} (USD)`} name={k} type="number" inputMode="decimal" step="0.01" min={k === "shippingCents" ? 0 : 0.01} max={10000} required defaultValue={(editing[k] / 100).toFixed(2)} />)}
            <p className="text-sm text-soft">New orders use these prices right away. Orders already placed keep theirs. Sellers set their own retail prices, so raising production cost lowers their profit.</p>
            <div className="flex justify-end gap-2"><button type="button" className="btn btn-plain" onClick={() => setEditing(null)}>Cancel</button><button className="btn btn-primary" disabled={busy}>Save prices</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
