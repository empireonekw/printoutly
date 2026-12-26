"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Mockup from "@/components/Mockup";
import { api, Icon, Modal, useToast } from "@/components/ui";
import { money } from "@/lib/format";
import { TILE } from "@/lib/mockups";
import EtsyPublish, { onEtsy } from "./EtsyPublish";

const skuFor = (p, color, size) => `${p.sku}-${color}-${size}`.toUpperCase().replace(/[^A-Z0-9-]+/g, "");

export default function ProductList({ products, etsyStores }) {
  const router = useRouter();
  const toast = useToast();
  const [skus, setSkus] = useState(null);
  const [publishing, setPublishing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied");
    } catch {
      toast("Your browser blocked copying. Select the text instead.", "error");
    }
  }
  async function archive() {
    setBusy(true);
    try {
      await api(`products/${removing._id}`, "DELETE");
      toast(`${removing.title} archived`);
      setRemoving(null);
      router.refresh();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
  }
  const rows = skus ? skus.colors.flatMap((c) => skus.catalogItem.sizes.map((s) => ({ c, s: s.name, sku: skuFor(skus, c, s.name) }))) : [];

  return (
    <>
      <ul className="grid grid-cols-1 gap-x-5 gap-y-9 min-[460px]:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const color = p.catalogItem.colors.find((c) => c.name === p.colors[0]);
          return (
            <li key={p._id}>
              <Link href={`/products/${p._id}`} className="block rounded-tile p-5" style={{ background: TILE[p.mockup] }} aria-label={`Edit ${p.title}`}>
                <Mockup type={p.mockup} color={color.hex} layers={p.layers} />
              </Link>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <h2 className="truncate text-[17px]">{p.title}</h2>
                <b className="num">{money(p.retailCents)}</b>
              </div>
              <p className="text-sm text-soft">
                {money(p.retailCents - p.catalogItem.baseCents)} margin before shipping{p.stores.length > 0 && `, listed in ${p.stores.map((s) => s.name).join(", ")}`}
              </p>
              {p.blocked && <p className="mt-1 text-sm font-semibold text-tomato">Taken down by Printoutly: {p.blockReason} New orders for it are refused.</p>}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Link href={`/products/${p._id}`} className="btn btn-plain btn-sm">Edit</Link>
                <button className="btn btn-plain btn-sm" onClick={() => setSkus(p)}>SKUs</button>
                {!p.blocked && <button className="btn btn-plain btn-sm" onClick={() => setPublishing(p)}>{onEtsy(p, etsyStores) ? "On Etsy" : "Publish to Etsy"}</button>}
                <button className="btn btn-quiet btn-sm ml-auto text-soft" onClick={() => setRemoving(p)} aria-label={`Archive ${p.title}`}><Icon name="trash" size={18} /></button>
              </div>
            </li>
          );
        })}
      </ul>
      <Modal open={Boolean(skus)} onClose={() => setSkus(null)} title={skus ? `${skus.title} SKUs` : ""}>
        <p className="mb-4 text-soft">Use these on the matching variants in your shop. Orders are matched by SKU.</p>
        <button className="btn btn-plain mb-3" onClick={() => copy(rows.map((r) => r.sku).join("\n"))}><Icon name="copy" size={18} />Copy all {rows.length}</button>
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.sku} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0"><p>{r.c}, {r.s}</p><p className="truncate text-sm text-soft select-all">{r.sku}</p></div>
              <button className="btn btn-quiet" onClick={() => copy(r.sku)} aria-label={`Copy ${r.sku}`}><Icon name="copy" size={18} /></button>
            </li>
          ))}
        </ul>
      </Modal>
      <Modal open={Boolean(publishing)} onClose={() => setPublishing(null)} title={publishing ? `${publishing.title} on Etsy` : ""}>
        {publishing && <EtsyPublish key={publishing._id} product={publishing} stores={etsyStores} onClose={() => setPublishing(null)} />}
      </Modal>
      <Modal open={Boolean(removing)} onClose={() => setRemoving(null)} title="Archive this product?">
        <p>{removing?.title} leaves your product list. Orders for its SKUs will still be printed until you remove it from your shop.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn btn-plain" onClick={() => setRemoving(null)}>Keep it</button>
          <button className="btn btn-danger" onClick={archive} disabled={busy}>Archive product</button>
        </div>
      </Modal>
    </>
  );
}
