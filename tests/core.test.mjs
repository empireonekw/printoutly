import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createMockGateway } from "../lib/payments/mockMemoryGateway.js";
import { signToken, verifyToken, encrypt, decrypt } from "../lib/crypto.js";
import { platforms, parseOrder, signBody, verifySignature } from "../lib/webhooks.js";
import { sanitizeLayers, TEMPLATES } from "../lib/design.js";

process.env.ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64url");
const u = "user1";

test("two-step charge moves money available -> held -> spent", async () => {
  const g = createMockGateway();
  await g.topUp({ userId: u, amountCents: 5000, idempotencyKey: "t1" });
  await g.authorize({ userId: u, orderId: "o1", amountCents: 2000, idempotencyKey: "a1" });
  assert.deepEqual(await g.getBalance(u), { available: 3000, held: 2000, currency: "USD" });
  await g.capture({ userId: u, orderId: "o1", idempotencyKey: "c1" });
  assert.deepEqual(await g.getBalance(u), { available: 3000, held: 0, currency: "USD" });
});

test("void releases a hold, refunds a capture, and only pays once", async () => {
  const g = createMockGateway();
  await g.topUp({ userId: u, amountCents: 5000, idempotencyKey: "t" });
  for (const o of ["a", "b"]) await g.authorize({ userId: u, orderId: o, amountCents: 1000, idempotencyKey: `h${o}` });
  await g.capture({ userId: u, orderId: "b", idempotencyKey: "cb" });
  assert.equal((await g.voidOrder({ userId: u, orderId: "a", idempotencyKey: "va" })).type, "release");
  assert.equal((await g.voidOrder({ userId: u, orderId: "b", idempotencyKey: "vb" })).type, "refund");
  await g.voidOrder({ userId: u, orderId: "b", idempotencyKey: "vb" });
  assert.deepEqual(await g.getBalance(u), { available: 5000, held: 0, currency: "USD" });
  await assert.rejects(g.capture({ userId: u, orderId: "a", idempotencyKey: "late" }), { code: "no_hold" });
});

test("idempotency replays the same request and rejects a changed one", async () => {
  const g = createMockGateway();
  const first = await g.topUp({ userId: u, amountCents: 100, idempotencyKey: "k" });
  const again = await g.topUp({ userId: u, amountCents: 100, idempotencyKey: "k" });
  assert.equal(first.id, again.id);
  assert.equal((await g.getBalance(u)).available, 100);
  await assert.rejects(g.topUp({ userId: u, amountCents: 999, idempotencyKey: "k" }), { code: "idempotency_conflict" });
});

test("refuses overspending and bad amounts", async () => {
  const g = createMockGateway();
  await assert.rejects(g.payout({ userId: u, amountCents: 1, idempotencyKey: "p" }), { code: "insufficient_funds" });
  await assert.rejects(g.topUp({ userId: u, amountCents: -5, idempotencyKey: "n" }), { code: "invalid_amount" });
  await assert.rejects(g.topUp({ userId: u, amountCents: 1.5, idempotencyKey: "f" }), { code: "invalid_amount" });
});

test("snapshot survives a restart, idempotency keys included", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "po-"));
  const file = path.join(dir, "p.json");
  await createMockGateway({ file }).topUp({ userId: u, amountCents: 700, idempotencyKey: "k" });
  const g = createMockGateway({ file });
  await g.topUp({ userId: u, amountCents: 700, idempotencyKey: "k" });
  assert.equal((await g.getBalance(u)).available, 700);
  fs.rmSync(dir, { recursive: true });
});

test("session tokens reject tampering and expiry", () => {
  const t = signToken({ uid: "1", exp: Date.now() + 1000 }, "s");
  assert.equal(verifyToken(t, "s").uid, "1");
  assert.equal(verifyToken(t, "other"), null);
  assert.equal(verifyToken("x" + t, "s"), null);
  assert.equal(verifyToken(signToken({ uid: "1", exp: 1 }, "s"), "s"), null);
});

test("secrets round-trip through encryption", () => assert.equal(decrypt(encrypt("whsec")), "whsec"));

test("every platform: sample payload parses back, signature checks out", () => {
  const input = {
    id: 123456,
    customer: { name: "Ada Park", email: "a@example.com", address: "1 Road", city: "Oslo", country: "NO" },
    lines: [{ sku: "X-1", quantity: 2, priceCents: 2499 }],
  };
  for (const p of Object.keys(platforms)) {
    const raw = JSON.stringify(platforms[p].sample(input));
    const out = parseOrder(p, JSON.parse(raw));
    assert.equal(out.externalOrderId, "123456", p);
    assert.deepEqual(out.customer, input.customer, p);
    assert.deepEqual(out.lines, input.lines, p);
    assert.ok(verifySignature(raw, signBody(raw, "s"), "s"));
    assert.ok(!verifySignature(raw + " ", signBody(raw, "s"), "s"));
    assert.equal(parseOrder(p, {}), null);
  }
});

test("design sanitizer drops hostile layers and keeps templates intact", () => {
  assert.deepEqual(sanitizeLayers([{ type: "image", src: "javascript:alert(1)" }, { type: "image", src: "https://evil.test/x.png" }, { type: "shape", shape: "constructor" }, null]), []);
  for (const t of TEMPLATES) assert.equal(sanitizeLayers(t.layers).length, t.layers.length);
});

test("every catalog item has a drawing, a tile colour and a known department", async () => {
  const { CATALOG } = await import("../lib/catalogData.js");
  const { AREAS, TILE } = await import("../lib/mockups.js");
  const { DEPARTMENTS } = await import("../lib/departments.js");
  const drawn = fs.readFileSync(new URL("../components/Mockup.jsx", import.meta.url), "utf8");
  const known = DEPARTMENTS.map((d) => d.id);
  assert.equal(new Set(CATALOG.map((i) => i.slug)).size, CATALOG.length);
  for (const i of CATALOG) {
    assert.ok(AREAS[i.mockup] && TILE[i.mockup] && drawn.includes(`  ${i.mockup}: (c, line`), i.slug);
    assert.ok(i.departments.length && i.departments.every((d) => known.includes(d)), i.slug);
    assert.ok(i.suggestedCents > i.baseCents + i.shippingCents || i.slug === "die-cut-sticker", `${i.slug} loses money`);
  }
});

test("guides have unique links, real covers and text", async () => {
  const { GUIDES } = await import("../lib/guides.js");
  const { CATALOG } = await import("../lib/catalogData.js");
  const { TEMPLATES } = await import("../lib/design.js");
  const { AREAS } = await import("../lib/mockups.js");
  assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length);
  for (const g of GUIDES) {
    assert.ok(AREAS[g.cover.type] && TEMPLATES.some((t) => t.id === g.cover.design), g.slug);
    for (const s of g.sections(CATALOG)) assert.ok(s.h && (s.p?.length || s.steps?.length), `${g.slug}: ${s.h}`);
  }
});

test("etsy: sign-in link, webhook signature, receipt rules and address", async () => {
  process.env.ETSY_API_KEY = "key";
  process.env.APP_URL = "https://shop.test/";
  const { carrierOf, newSignIn, signInUrl, verifyEtsyWebhook } = await import("../lib/etsy.js");
  const { receiptAction } = await import("../lib/etsySync.js");
  const crypto = await import("node:crypto");

  const s = newSignIn();
  const q = new URL(signInUrl(s)).searchParams;
  assert.equal(q.get("redirect_uri"), "https://shop.test/api/etsy/callback");
  assert.equal(q.get("code_challenge"), crypto.createHash("sha256").update(s.verifier).digest("base64url"));
  assert.equal(q.get("scope"), "shops_r shops_w transactions_r transactions_w listings_r listings_w");

  const key = Buffer.from("a test signing key");
  const secret = `whsec_${key.toString("base64")}`;
  const at = String(Math.floor(Date.now() / 1000));
  const good = crypto.createHmac("sha256", key).update(`m1.${at}.{}`).digest("base64");
  const h = (sig, t = at) => new Headers({ "webhook-id": "m1", "webhook-timestamp": t, "webhook-signature": sig });
  assert.ok(verifyEtsyWebhook("{}", h(good), secret));
  assert.ok(verifyEtsyWebhook("{}", h(`v1,bad v1,${good}`), secret));
  assert.ok(!verifyEtsyWebhook("{ }", h(good), secret));
  assert.ok(!verifyEtsyWebhook("{}", h(good), ""));
  assert.ok(!verifyEtsyWebhook("{}", h(good), secret, Date.now() + 600_000));

  const connected = new Date("2026-01-01");
  const r = { status: "Paid", is_paid: true, is_shipped: false, created_timestamp: connected / 1000 + 5 };
  assert.equal(receiptAction(r, connected), "import");
  assert.equal(receiptAction({ ...r, created_timestamp: connected / 1000 - 5 }, connected), null);
  assert.equal(receiptAction({ ...r, is_shipped: true }, connected), null);
  assert.equal(receiptAction({ ...r, is_paid: false }, connected), null);
  assert.equal(receiptAction({ ...r, status: "Canceled" }, connected), "cancel");

  const o = parseOrder("etsy", { receipt_id: 9, name: "Pat O&#39;Neil", first_line: "1 Road", second_line: "Apt 2", city: "Austin", state: "TX", zip: "78701", country_iso: "US", transactions: [{ sku: "A", quantity: 1, price: { amount: 2000, divisor: 100, currency_code: "EUR" } }] });
  assert.deepEqual([o.customer.name, o.customer.address, o.customer.city], ["Pat O'Neil", "1 Road, Apt 2", "Austin TX 78701"]);
  assert.equal(o.lines[0].priceCents, undefined);
  assert.equal(carrierOf("1Z999AA10123456784"), "ups");
  assert.equal(carrierOf("PO123"), "other");
});

test("etsy listings: every catalog item has a category, valid SKUs and matching variations", async () => {
  const { CATALOG } = await import("../lib/catalogData.js");
  const { cleanTitle, leadDays, listingInventory, listingText, taxonomyId, variationImages } = await import("../lib/etsyListing.js");
  for (const item of CATALOG) {
    assert.ok(taxonomyId(item) > 0, item.slug);
    const [min, max] = leadDays({ leadDays: "2-4", ...item });
    assert.ok(min > 0 && max >= min, item.slug);
    const product = { sku: "P1234ABCD", title: item.title, colors: item.colors.map((c) => c.name) };
    const inv = listingInventory(product, item, 20, 5);
    assert.equal(inv.products.length, item.colors.length * item.sizes.length);
    assert.ok(inv.products.every((p) => p.sku.length <= 32), item.slug);
    assert.equal(new Set(inv.products.map((p) => p.sku)).size, inv.products.length);
    assert.ok(inv.products.every((p) => p.property_values.length === inv.sku_on_property.length));
    const one = listingInventory({ ...product, colors: [item.colors[0].name] }, { ...item, sizes: [{ name: "One size" }] }, 20, 5);
    assert.deepEqual([one.products.length, one.products[0].property_values, one.sku_on_property], [1, [], []]);
    assert.ok(listingText(product, { leadDays: "2-4", ...item }).description.length > 40);
  }
  assert.equal(cleanTitle("A & B & C: 100% 🎉 good: <b>"), "A & B C: 100% good <b>");
  const v = (id, values) => ({ property_values: [{ property_id: 513, value_ids: [id], values }] });
  assert.deepEqual(variationImages({ products: [v(1, ["Ink"]), v(1, ["Ink"]), v(2, ["Sky"])] }, { Ink: 9 }), [{ property_id: 513, value_id: 1, image_id: 9 }]);
});

test("wallet adjustments: once per key, never below zero, included in the totals", async () => {
  const { createMockGateway } = await import("../lib/payments/mockMemoryGateway.js");
  const g = createMockGateway();
  const add = { userId: "u", amountCents: 500, memo: "Goodwill", idempotencyKey: "a" };
  await g.adjust(add);
  assert.equal((await g.adjust(add)).replayed, true);
  await assert.rejects(g.adjust({ ...add, amountCents: 900 }), /already used/);
  await assert.rejects(g.adjust({ ...add, amountCents: -501, idempotencyKey: "b" }), /available balance/);
  await g.adjust({ ...add, amountCents: -200, idempotencyKey: "c" });
  assert.deepEqual(await g.getTotals(), { available: 300, held: 0 });
});
