"use client";

import { useState } from "react";
import Mockup from "@/components/Mockup";
import { Badge, Field, Modal } from "@/components/ui";
import { fullDate, money } from "@/lib/format";
import { TILE } from "@/lib/mockups";
import { UserLink } from "./Parts";
import { useAct } from "./useAct";

export default function ProductGrid({ products }) {
  const { act, busy } = useAct();
  const [removing, setRemoving] = useState(null);
  const set = (p, body, done) => act(`products/${p._id}`, "PATCH", body, done);
  return (
    <>
      <ul className="grid grid-cols-1 gap-x-5 gap-y-8 min-[460px]:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <li key={p._id}>
            <div className="rounded-tile p-5" style={{ background: TILE[p.mockup] }}>
              <Mockup type={p.mockup} color={(p.catalogItem?.colors.find((c) => c.name === p.colors[0]) ?? p.catalogItem?.colors[0])?.hex ?? "#ffffff"} layers={p.layers} label={p.title} />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-3"><h2 className="truncate text-[17px]">{p.title}</h2><b className="num">{money(p.retailCents)}</b></div>
            <p className="text-sm text-soft"><UserLink user={p.user} />, {fullDate(p.createdAt)}</p>
            {p.blocked && <p className="mt-1 text-sm font-semibold text-tomato">Taken down: {p.blockReason}</p>}
            <div className="mt-2.5 flex items-center gap-2">
              {p.blocked
                ? <button className="btn btn-plain btn-sm" disabled={busy} onClick={() => set(p, { blocked: false }, `${p.title} is back`)}>Put back</button>
                : <button className="btn btn-danger btn-sm" onClick={() => setRemoving(p)}>Take down</button>}
              {p.archived && <Badge>Archived by seller</Badge>}
            </div>
          </li>
        ))}
      </ul>
      <Modal open={Boolean(removing)} onClose={() => setRemoving(null)} title="Take this product down?">
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await set(removing, { blocked: true, reason: new FormData(e.currentTarget).get("reason") }, `${removing.title} taken down`)) setRemoving(null); }}>
          <p>We refuse new orders for {removing?.title}. Orders already here stay. If it is listed on Etsy, that listing is not removed.</p>
          <Field label="Reason" name="reason" required maxLength={300} hint="The seller sees this on the product." />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-plain" onClick={() => setRemoving(null)}>Keep it</button>
            <button className="btn btn-danger" disabled={busy}>Take down</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
