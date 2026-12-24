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
