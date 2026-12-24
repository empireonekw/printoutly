"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Mockup from "@/components/Mockup";
import { api, Field, useToast } from "@/components/ui";
import { TILE } from "@/lib/mockups";
import { mockupJpg } from "./mockupImage";

const LISTINGS = "https://www.etsy.com/your/shops/me/tools/listings";
const SHIPPING = "https://www.etsy.com/your/shops/me/tools/shipping-profiles";
export const onEtsy = (product, stores) => stores.some((s) => product.etsy?.some((e) => e.done && e.shopId === s.etsy.shopId));

export default function EtsyPublish({ product, stores, onClose }) {
  const router = useRouter();
  const toast = useToast();
  const [storeId, setStoreId] = useState(stores[0]?._id);
  const [options, setOptions] = useState(null);
  const [step, setStep] = useState("");
  const [done, setDone] = useState(false);
  const drawings = useRef({});
  const store = stores.find((s) => s._id === storeId);
  const listed = !done && store && onEtsy(product, [store]);
  const colors = product.catalogItem.colors.filter((c) => product.colors.includes(c.name));

  useEffect(() => {
    if (!storeId) return;
    let current = true;
    api(`products/${product._id}/etsy?store=${storeId}`).then(
      (o) => current && setOptions(o),
      (err) => current && setOptions({ error: err.message })
    );
    return () => { current = false; };
  }, [product._id, storeId]);

  async function submit(e) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    try {
      setStep("Drawing pictures");
      for (const c of colors) body.append(`image:${c.name}`, await mockupJpg(drawings.current[c.name], TILE[product.mockup]), "picture.jpg");
      setStep("Sending to Etsy");
      const res = await fetch(`/api/products/${product._id}/etsy?store=${storeId}`, { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
      setDone(true);
      router.refresh();
    } catch (err) {
      toast(err.message, "error");
    }
    setStep("");
  }

  if (!stores.length) {
    return (
      <div className="space-y-5">
        <p>Connect your Etsy shop first. Then this product can go there with its pictures, colors, sizes and SKUs.</p>
        <a href="/api/etsy/connect" className="btn btn-primary btn-lg w-full">Connect with Etsy</a>
      </div>
    );
  }
  if (done) {
    return (
      <div className="space-y-5">
        <p><b>{product.title}</b> is a draft in {store.name}. Buyers cannot see it yet.</p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Open it on Etsy, under Listings, then Drafts.</li>
          <li>Check the category and text, and add photos of the real product if you have them.</li>
          <li>Under production partners, say who prints it. Etsy asks for this when someone else makes your design.</li>
          <li>Publish it. Etsy charges its listing fee at that point.</li>
        </ol>
        <div className="flex flex-wrap justify-end gap-2">
          <button className="btn btn-plain" onClick={onClose}>Close</button>
          <a href={LISTINGS} target="_blank" rel="noreferrer" className="btn btn-primary">Open Etsy listings</a>
        </div>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <ul className="grid grid-cols-4 gap-2" aria-label="Pictures that will be sent">
        {colors.map((c) => (
          <li key={c.name} className="rounded-ctl p-2" style={{ background: TILE[product.mockup] }}>
            <Mockup type={product.mockup} color={c.hex} layers={product.layers} label={c.name} svgRef={(el) => { drawings.current[c.name] = el; }} />
          </li>
        ))}
      </ul>
      {stores.length > 1 && (
        <Field label="Etsy shop">{(id) => <select id={id} className="field" value={storeId} disabled={Boolean(step)} onChange={(e) => { setOptions(null); setStoreId(e.target.value); }}>{stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>}</Field>
      )}
      {listed ? (
        <>
          <p>This product is already in {store.name}. Changes you make here do not reach Etsy, so edit the listing there. To send it again, delete that listing first.</p>
          <a href={LISTINGS} target="_blank" rel="noreferrer" className="btn btn-plain w-full">Open Etsy listings</a>
          {options?.currency && <Form {...{ options, product, step }} again />}
        </>
      ) : !options ? <p className="text-soft" role="status">Asking Etsy about {store.name}</p>
        : options.error ? <p className="font-semibold text-tomato">{options.error}</p>
        : options.reconnect ? (
          <>
            <p>Etsy needs your permission before we can create listings. Approve once more and you are set. Your orders stay as they are.</p>
            <a href="/api/etsy/connect" className="btn btn-primary btn-lg w-full">Approve on Etsy</a>
          </>
        ) : <Form {...{ options, product, step }} />}
    </form>
  );
}

function Form({ options, product, step, again }) {
  const { currency, profiles } = options;
  const { baseCents, sizes } = product.catalogItem;
  const cost = (baseCents + Math.max(...sizes.map((s) => s.extraCents))) / 100;
  if (!profiles.length) {
    return (
      <>
        <p>Your Etsy shop has no shipping profile yet. Etsy needs one on every listing. Add one there, then open this window again.</p>
        <a href={SHIPPING} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg w-full">Add a shipping profile on Etsy</a>
      </>
    );
  }
  return (
    <>
      <Field label={`Price in ${currency}`} name="price" type="number" min={currency === "USD" ? cost.toFixed(2) : "0.20"} max="50000" step="0.01" required defaultValue={currency === "USD" ? (product.retailCents / 100).toFixed(2) : ""}
        hint={currency === "USD" ? undefined : `Your shop sells in ${currency}. Your price here is $${(product.retailCents / 100).toFixed(2)}.`} />
      <Field label="Shipping profile">{(id) => <select id={id} name="shippingProfile" className="field">{profiles.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>}</Field>
      <button className={`btn btn-lg w-full ${again ? "btn-plain" : "btn-primary"}`} disabled={Boolean(step)}>{step || (again ? "I deleted it, send again" : "Create draft on Etsy")}</button>
      <p className="text-sm text-soft">It arrives as a draft. Nothing is public, and Etsy charges nothing, until you publish it there.</p>
    </>
  );
}
