"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Empty, Field, Icon, Modal, PageHeader, useToast } from "@/components/ui";
import { dayTime, ORDER_STATUS, PLATFORM } from "@/lib/format";

const TINT = { shopify: "#cde4d9", etsy: "#fbdccd", woocommerce: "#dcd8f0" };

export default function StoreList({ stores, headers, hasProducts, appUrl }) {
  const router = useRouter();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [platform, setPlatform] = useState("shopify");
  const [setup, setSetup] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState("");

  async function run(key, fn) {
    setBusy(key);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy("");
  }
  const copy = (text) => navigator.clipboard.writeText(text).then(() => toast("Copied"), () => toast("Your browser blocked copying. Select the text instead.", "error"));

  const connect = (e) => {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(e.currentTarget)), platform };
    run("add", async () => {
      const { store, secret } = await api("stores", "POST", body);
      setAdding(false);
      setSetup({ _id: store._id, name: store.name, platform, secret });
    });
  };
  const testOrder = (s) => run(`test${s._id}`, async () => {
    const r = await api(`stores/${s._id}/test-order`, "POST");
    toast(`Test order ${r.number} received: ${ORDER_STATUS[r.status].label.toLowerCase()}`);
  });

  return (
    <>
      <PageHeader title="Stores" sub="Orders from a connected store arrive here on their own, matched to your products by SKU.">
        {stores.length > 0 && <button className="btn btn-primary" onClick={() => setAdding(true)}><Icon name="plus" />Connect store</button>}
      </PageHeader>
      {!stores.length && (
        <Empty title="No stores connected" text="Connect Shopify, Etsy or WooCommerce. You will get a webhook address and a signing secret to paste into it.">
          <button className="btn btn-primary" onClick={() => setAdding(true)}>Connect a store</button>
        </Empty>
      )}
      <ul className="space-y-4">
        {stores.map((s) => (
          <li key={s._id} className="panel flex flex-wrap items-center gap-x-6 gap-y-4 p-5">
            <span className="grid size-13 place-items-center rounded-ctl text-xl font-extrabold" style={{ background: TINT[s.platform] }} aria-hidden="true">{PLATFORM[s.platform][0]}</span>
            <div className="min-w-48 flex-1">
              <h2 className="text-lg">{s.name}</h2>
              <p className="text-sm text-soft">{PLATFORM[s.platform]}. {s.lastEventAt ? `Last order ${dayTime(s.lastEventAt)}` : "No orders received yet"}</p>
            </div>
            <label className="flex min-h-10 items-center gap-2.5">
              <input type="checkbox" className="size-4.5 accent-brand" checked={s.autoProduce} disabled={busy === `auto${s._id}`}
                onChange={(e) => { const autoProduce = e.target.checked; run(`auto${s._id}`, () => api(`stores/${s._id}`, "PATCH", { autoProduce })); }} />
              Auto-produce
            </label>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-plain" disabled={!hasProducts || busy === `test${s._id}`} title={hasProducts ? undefined : "Create a product first"} onClick={() => testOrder(s)}>{busy === `test${s._id}` ? "Sending" : "Send test order"}</button>
              <button className="btn btn-plain" onClick={() => run(`get${s._id}`, async () => { const r = await api(`stores/${s._id}`); setSetup({ ...r.store, secret: r.secret }); })}>Webhook setup</button>
              <button className="btn btn-quiet text-soft" onClick={() => setRemoving(s)} aria-label={`Disconnect ${s.name}`}><Icon name="trash" /></button>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={adding} onClose={() => setAdding(false)} title="Connect a store">
        <form onSubmit={connect} className="space-y-5">
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Platform">
            {Object.keys(TINT).map((p) => (
              <button type="button" key={p} aria-pressed={platform === p} onClick={() => setPlatform(p)} className={`min-h-16 rounded-ctl border-2 px-1 font-semibold ${platform === p ? "border-ink" : "border-transparent"}`} style={{ background: TINT[p] }}>{PLATFORM[p]}</button>
            ))}
          </div>
          <Field label="Store name" name="name" required maxLength={80} />
          <Field label="Store address (optional)" name="url" maxLength={200} placeholder="yourshop.com" />
          <Field label="Signing secret (optional)" name="secret" minLength={8} maxLength={200} autoComplete="off" hint="Shopify shows you its own secret: paste it here. Leave empty and we will create one." />
          <button className="btn btn-primary btn-lg w-full" disabled={busy === "add"}>Connect store</button>
        </form>
      </Modal>
      <Modal open={Boolean(setup)} onClose={() => setSetup(null)} title={setup ? `${setup.name} webhook` : ""}>
        {setup && (
          <div className="space-y-5">
            <p className="text-soft">In {PLATFORM[setup.platform]}, add a webhook for new orders using these values.</p>
            {[["Webhook address", `${appUrl}/api/webhooks/${setup.platform}?store=${setup._id}`], ["Signing secret", setup.secret], ["Signature header", headers[setup.platform]]].map(([label, value]) => (
              <div key={label}>
                <p className="mb-1.5 text-sm font-semibold">{label}</p>
                <div className="flex gap-2">
                  <code className="flex-1 rounded-ctl bg-mist px-3 py-2.5 text-sm break-all select-all">{value}</code>
                  <button className="btn btn-plain" onClick={() => copy(value)} aria-label={`Copy ${label.toLowerCase()}`}><Icon name="copy" size={18} /></button>
                </div>
              </div>
            ))}
            <p className="text-sm text-soft">
              The signature is a base64 HMAC-SHA256 of the raw request body.
              {setup.platform === "etsy" && " Etsy does not sign this way itself, so send its orders through a small relay that does."}
            </p>
          </div>
        )}
      </Modal>
      <Modal open={Boolean(removing)} onClose={() => setRemoving(null)} title="Disconnect this store?">
        <p>New orders from {removing?.name} will be refused. Orders you already have stay here.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn btn-plain" onClick={() => setRemoving(null)}>Keep it</button>
          <button className="btn btn-danger" disabled={busy === "del"} onClick={() => run("del", async () => { await api(`stores/${removing._id}`, "DELETE"); toast("Store disconnected"); setRemoving(null); })}>Disconnect store</button>
        </div>
      </Modal>
    </>
  );
}
