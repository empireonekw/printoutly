"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Mockup from "@/components/Mockup";
import { Filters, Pager, Search } from "@/components/admin/Parts";
import { api, Badge, Empty, Field, Icon, Modal, PageHeader, useToast } from "@/components/ui";
import { day, dayTime, money, ORDER_STATUS, PLATFORM } from "@/lib/format";
import { TILE } from "@/lib/mockups";

const Status = ({ s }) => <Badge tone={ORDER_STATUS[s].tone}>{ORDER_STATUS[s].label}</Badge>;
const DONE = { pay: "Funds reserved", produce: "Sent to production", cancel: "Order cancelled", ship: "Marked as shipped", deliver: "Marked as delivered" };

export default function OrderList({ orders, products, admin, openId }) {
  const isAdmin = Boolean(admin);
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(openId);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const order = orders.find((o) => o._id === open) ?? (admin?.linked?._id === open ? admin.linked : undefined);
  const shown = orders.filter((o) => filter === "all" || o.status === filter);

  async function act(target, action, extra) {
    setBusy(true);
    try {
      await api(`orders/${target._id}`, "PATCH", { action, ...extra });
      toast(`${target.number}: ${DONE[action].toLowerCase()}`);
      setConfirming(false);
    } catch (err) {
      toast(err.message, "error");
    }
    router.refresh();
    setBusy(false);
  }
  const close = () => { setOpen(null); setConfirming(false); };

  return (
    <>
      <PageHeader title="Orders" sub={isAdmin ? "Every order from every seller. Add tracking when a parcel leaves the building." : undefined}>
        {!isAdmin && products.length > 0 && <button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" />New order</button>}
      </PageHeader>

      {isAdmin && (
        <>
          <Search action="/orders" q={admin.q} keep={{ status: admin.status }} label="Order, customer, product, tracking or seller" />
          <Filters base="/orders" name="status" value={admin.status} params={{ q: admin.q }}
            options={[["", "All", Object.values(admin.counts).reduce((a, b) => a + b, 0)], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label, admin.counts[k] ?? 0])]} />
        </>
      )}
      {isAdmin && !orders.length && (admin.q || admin.status) ? <p className="rounded-tile bg-mist p-8 text-center text-soft">No orders match.</p> : !orders.length ? (
        isAdmin || products.length ? (
          <Empty title="No orders yet" text={isAdmin ? "Orders show up here as merchants receive them." : "Send a test order from a connected store, or create one by hand."} href={isAdmin ? undefined : "/stores"} action="Go to stores" />
        ) : (
          <Empty title="No orders yet" text="Orders need a product to print. Design one first." href="/products/new" action="Design a product" />
        )
      ) : (
        <>
          {!isAdmin && <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
            {[["all", "All"], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => {
              const n = k === "all" ? orders.length : orders.filter((o) => o.status === k).length;
              return (n > 0 || k === filter) && (
                <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)} className={`min-h-9 rounded-ctl px-3.5 font-semibold ${filter === k ? "bg-ink text-white" : "bg-mist hover:bg-line"}`}>{label} <span className="num font-normal">{n}</span></button>
              );
            })}
          </div>}
          <div className="panel overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="border-b border-line text-sm text-soft">
                <tr>{["Order", "Date", ...(isAdmin ? ["Seller"] : []), "Customer", "Source", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}<th className="px-4 py-3 text-right font-semibold">Cost</th>{!isAdmin && <th className="px-4 py-3 text-right font-semibold">Profit</th>}<th /></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((o) => (
                  <tr key={o._id} className="hover:bg-mist">
                    <td className="px-4 py-3"><button className="link" onClick={() => setOpen(o._id)}>{o.number}</button></td>
                    <td className="px-4 whitespace-nowrap">{day(o.createdAt)}</td>
                    {isAdmin && <td className="px-4">{o.user ? <Link href={`/admin/users/${o.user._id}`} className="link">{o.user.businessName || o.user.name}</Link> : "Unknown"}</td>}
                    <td className="px-4">{o.customer.name}<span className="block text-sm text-soft">{o.items.reduce((n, i) => n + i.quantity, 0)} x {o.items[0]?.title}{o.items.length > 1 && ` and ${o.items.length - 1} more`}</span></td>
                    <td className="px-4 whitespace-nowrap">{PLATFORM[o.platform]}</td>
                    <td className="px-4"><Status s={o.status} /></td>
                    <td className="num px-4 text-right">{money(o.costCents)}</td>
                    {!isAdmin && <td className="num px-4 text-right">{o.status === "cancelled" ? "" : money(o.retailCents - o.costCents)}</td>}
                    <td className="px-4 py-2 text-right">
                      {!isAdmin && o.status === "ready" && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act(o, "produce")}>Produce</button>}
                      {isAdmin && o.status === "in_production" && <button className="btn btn-primary btn-sm" onClick={() => setOpen(o._id)}>Ship</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <p className="p-8 text-center text-soft">No orders with this status.</p>}
          </div>
          {isAdmin && <Pager base="/orders" page={admin.page} pages={admin.pages} params={{ q: admin.q, status: admin.status }} />}
        </>
      )}

      <Modal open={Boolean(order)} onClose={close} title={order ? `Order ${order.number}` : ""} wide>
        {order && (
          <div className="grid gap-7 md:grid-cols-[1.3fr_1fr]">
            <div>
              <div className="mb-4 flex items-center gap-3"><Status s={order.status} /><span className="text-sm text-soft">{order.storeName}</span></div>
              <ul className="space-y-3">
                {order.items.map((i) => (
                  <li key={i.sku} className="flex items-center gap-4">
                    <span className="size-16 shrink-0 rounded-ctl p-1.5" style={{ background: TILE[i.mockup] }}><Mockup type={i.mockup} color={i.color.hex} /></span>
                    <span className="flex-1"><b>{i.title}</b><span className="block text-sm text-soft">{i.color.name}, {i.size}, quantity {i.quantity}</span></span>
                    <span className="num">{money(i.unitCostCents * i.quantity)}</span>
                  </li>
                ))}
              </ul>
              <dl className="num mt-5 space-y-1.5 border-t border-line pt-4">
                <div className="flex justify-between"><dt>Shipping</dt><dd>{money(order.shippingCents)}</dd></div>
                <div className="flex justify-between font-bold"><dt>Production cost</dt><dd>{money(order.costCents)}</dd></div>
                {!isAdmin && <div className="flex justify-between"><dt>Customer paid</dt><dd>{money(order.retailCents)}</dd></div>}
                {!isAdmin && order.status !== "cancelled" && <div className="flex justify-between font-bold text-brand-dark"><dt>Your profit</dt><dd>{money(order.retailCents - order.costCents)}</dd></div>}
              </dl>
            </div>
            <div className="space-y-6">
              <div>
                <h3 className="mb-1 text-base">Ship to</h3>
                <p>{order.customer.name}<br />{order.customer.address || <span className="text-tomato">No address was shared. Check the order in your shop before printing.</span>}<br />{[order.customer.city, order.customer.country].filter(Boolean).join(", ")}</p>
                {order.tracking && <p className="mt-2">Tracking <b>{order.tracking}</b></p>}
              </div>
              <div>
                <h3 className="mb-2 text-base">History</h3>
                <ol className="space-y-2.5 border-l-2 border-line pl-4">
                  {order.timeline.map((t, n) => <li key={n}>{t.text}<span className="block text-sm text-soft">{dayTime(t.at)}</span></li>)}
                </ol>
              </div>
            </div>
            <div className="flex flex-wrap items-end justify-end gap-2 border-t border-line pt-5 md:col-span-2">
              {confirming ? (
                <>
                  <p className="mr-auto">{order.payment === "unpaid" ? "Nothing has been charged." : `${money(order.costCents)} goes back to the wallet.`} This cannot be undone.</p>
                  <button className="btn btn-plain" onClick={() => setConfirming(false)}>Keep order</button>
                  <button className="btn btn-danger" disabled={busy} onClick={() => act(order, "cancel")}>Cancel order</button>
                </>
              ) : (
                <>
                  {["awaiting_payment", "ready", "in_production"].includes(order.status) && <button className="btn btn-danger mr-auto" onClick={() => setConfirming(true)}>{order.payment === "captured" ? "Cancel and refund" : "Cancel order"}</button>}
                  {!isAdmin && order.status === "awaiting_payment" && <><Link href="/billing" className="btn btn-plain">Add funds</Link><button className="btn btn-primary" disabled={busy} onClick={() => act(order, "pay")}>Reserve {money(order.costCents)}</button></>}
                  {order.status === "ready" && <button className="btn btn-primary" disabled={busy} onClick={() => act(order, "produce")}>Send to production</button>}
                  {isAdmin && order.status === "in_production" && (
                    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); act(order, "ship", { tracking: new FormData(e.currentTarget).get("tracking") }); }}>
                      <Field label="Tracking number" name="tracking" required maxLength={60} />
                      <button className="btn btn-primary" disabled={busy}>Mark shipped</button>
                    </form>
                  )}
                  {isAdmin && order.status === "shipped" && <button className="btn btn-primary" disabled={busy} onClick={() => act(order, "deliver")}>Mark delivered</button>}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
      <Modal open={creating} onClose={() => setCreating(false)} title="New order">
        <NewOrder products={products} onDone={(o) => { setCreating(false); toast(`Order ${o.number} created: ${ORDER_STATUS[o.status].label.toLowerCase()}`); router.refresh(); }} />
      </Modal>
    </>
  );
}

function NewOrder({ products, onDone }) {
  const toast = useToast();
  const [pid, setPid] = useState(products[0]._id);
  const [busy, setBusy] = useState(false);
  // One key per opened form: a double click or retry cannot create two orders.
  const key = useRef(null);
  const product = products.find((p) => p._id === pid);

  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    key.current ??= crypto.randomUUID();
    setBusy(true);
    try {
      onDone((await api("orders", "POST", { ...f, quantity: Number(f.quantity), idempotencyKey: key.current })).order);
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  }
  const select = (label, name, options, props) => (
    <Field label={label}>{(id) => <select key={pid + name} id={id} name={name} className="field" {...props}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}</Field>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      {select("Product", "product", products.map((p) => [p._id, p.title]), { value: pid, onChange: (e) => setPid(e.target.value) })}
      <div className="grid grid-cols-3 gap-3">
        {select("Color", "color", product.colors.map((c) => [c, c]))}
        {select("Size", "size", product.catalogItem.sizes.map((s) => [s.name, s.name]))}
        <Field label="Quantity" name="quantity" type="number" min={1} max={500} defaultValue={1} required />
      </div>
      <Field label="Customer name" name="name" required maxLength={100} />
      <Field label="Address" name="address" required maxLength={200} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="City" name="city" required maxLength={100} />
        <Field label="Country" name="country" required maxLength={60} />
      </div>
      <button className="btn btn-primary btn-lg w-full" disabled={busy}>{busy ? "Creating" : "Create order"}</button>
    </form>
  );
}
