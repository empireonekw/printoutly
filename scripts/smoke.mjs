// End-to-end check of the running app: node --env-file=.env.local scripts/smoke.mjs
// Uses the seeded accounts. Leaves its test orders behind, disconnects its own store.
import assert from "node:assert/strict";
import crypto from "node:crypto";

const base = process.env.APP_URL || "http://localhost:3000";
if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(base)) throw new Error("Smoke test only runs against localhost.");

function client() {
  let cookie = "";
  return async (method, path, body, headers = {}) => {
    const raw = typeof body === "string";
    const res = await fetch(`${base}/api/${path}`, { method, headers: { cookie, "content-type": "application/json", ...headers }, body: body && (raw ? body : JSON.stringify(body)) });
    const set = res.headers.get("set-cookie");
    if (set) { assert.match(set, /HttpOnly/i); cookie = set.split(";")[0]; }
    const data = await res.json();
    return { ...data, state: data.status, status: res.status };
  };
}
const step = (s) => console.log("ok ", s);
const m = client(), admin = client(), anon = client();
const password = process.env.DEMO_PASSWORD;

for (const p of ["auth/me", "orders", "products", "stores", "payments/balance", "payments/ledger"]) assert.equal((await anon("GET", p)).status, 401, p);
assert.equal((await anon("POST", "auth/login", { email: { $gt: "" }, password: "x" })).status, 400);
assert.equal((await anon("POST", "auth/login", { email: "merchant@printoutly.test", password: "wrong" })).status, 401);
step("signed-out requests, injection and wrong password are refused");

assert.equal((await m("POST", "auth/login", { email: "merchant@printoutly.test", password })).status, 200);
assert.equal((await admin("POST", "auth/login", { email: "admin@printoutly.test", password })).status, 200);
step("merchant and admin log in");

// Start from an empty wallet so the numbers below are exact.
let b = await m("GET", "payments/balance");
if (b.available >= 100) await m("POST", "payments/payout", { amountCents: b.available, idempotencyKey: crypto.randomUUID() });

const { store, secret } = await m("POST", "stores", { name: "Smoke test store", platform: "shopify" });
const { products } = await m("GET", "products");
const sku = `${products.find((p) => p.sku === "DEMOTEE").sku}-SAND-M`;
const hook = (payload, key = secret) => {
  const body = JSON.stringify(payload);
  return anon("POST", `webhooks/shopify?store=${store._id}`, body, { "x-shopify-hmac-sha256": crypto.createHmac("sha256", key).update(body).digest("base64") });
};
const payload = (id, quantity = 2) => ({ id, name: `#${String(id).slice(-4)}`, email: "ada@example.com", shipping_address: { name: "Ada Park", address1: "1 Test Road", city: "Oslo", country_code: "NO" }, line_items: [{ sku, quantity, price: "28.00" }] });
const id = Date.now();
assert.equal((await hook(payload(id), "wrong-secret")).status, 401);
assert.equal((await hook({ ...payload(id), line_items: [{ sku: "NOPE", quantity: 1 }] })).status, 422);
step("forged signature and unknown SKU are refused");

const first = await hook(payload(id));
assert.equal(first.status, 200);
assert.equal(first.duplicate, false);
const again = await Promise.all([hook(payload(id)), hook(payload(id))]);
assert.ok(again.every((r) => r.duplicate && r.orderId === first.orderId));
const burst = await Promise.all([1, 2, 3].map(() => hook(payload(id + 1, 1))));
assert.equal(new Set(burst.map((r) => r.orderId)).size, 1);
step("repeated and simultaneous webhooks create one order");

const get = async (oid) => (await m("GET", "orders")).orders.find((o) => o._id === oid);
let o = await get(first.orderId);
const cost = 895 * 2 + 475 + 150;
assert.equal(o.costCents, cost);
assert.equal(o.status, "awaiting_payment");
const second = await get(burst[0].orderId);
const key = crypto.randomUUID();
const top = await m("POST", "payments/topup", { amountCents: 100_000, idempotencyKey: key });
assert.ok(top.funded >= 2);
const replay = await m("POST", "payments/topup", { amountCents: 100_000, idempotencyKey: key });
assert.equal(replay.entry.id, top.entry.id);
assert.equal((await m("POST", "payments/topup", { amountCents: 500, idempotencyKey: key })).status, 409);
step("top-up funds waiting orders and is idempotent");

b = await m("GET", "payments/balance");
await Promise.all([1, 2, 3].map(() => m("POST", "payments/charge", { orderId: o._id, step: "capture" })));
let after = await m("GET", "payments/balance");
assert.equal(b.held - after.held, cost);
assert.equal(after.available, b.available);
step("three simultaneous captures charge once");

assert.equal((await m("PATCH", `orders/${o._id}`, { action: "ship", tracking: "X" })).status, 403);
assert.equal((await admin("PATCH", `orders/${o._id}`, { action: "ship", tracking: "PO123" })).order.status, "shipped");
assert.equal((await m("PATCH", `orders/${o._id}`, { action: "cancel" })).status, 409);
assert.equal((await admin("PATCH", `orders/${o._id}`, { action: "deliver" })).order.status, "delivered");
step("only the print floor ships, shipped orders cannot be cancelled");

b = after;
await Promise.all([1, 2].map(() => m("PATCH", `orders/${second._id}`, { action: "cancel" })));
after = await m("GET", "payments/balance");
assert.equal(after.available - b.available, second.costCents);
assert.equal((await get(second._id)).payment, "released");
step("double cancel returns the money once");

const test = await m("POST", `stores/${store._id}/test-order`);
assert.equal(test.state, "ready");
assert.equal((await m("POST", "payments/charge", { orderId: test.orderId, step: "capture" })).order.payment, "captured");
const refund = await m("POST", "payments/refund", { orderId: test.orderId });
assert.equal(refund.order.payment, "refunded");
assert.equal((await m("GET", "payments/balance")).available, after.available);
step("test order: authorize, capture, refund");

const other = await admin("GET", `products/${products[0]._id}`);
assert.equal(other.status, 404);
assert.equal((await m("POST", "products", { catalogItem: products[0].catalogItem, title: "x", layers: [{ type: "image", src: "https://evil.test/a.png" }], colors: ["White"], retailCents: 5000 })).status, 400);
assert.equal((await m("DELETE", `stores/${store._id}`)).status, 200);
step("other accounts' products are hidden, unsafe artwork refused");
console.log("All smoke checks passed.");
