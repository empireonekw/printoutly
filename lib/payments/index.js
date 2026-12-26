import path from "node:path";
import { connectDb } from "../db.js";
import LedgerEntry from "../../models/LedgerEntry.js";
import { createMockGateway } from "./mockMemoryGateway.js";

// The one place that knows which gateway is in use. For Stripe: return a
// stripeGateway with the same methods here, nothing else changes.
const gateway = (globalThis.__printoutlyGateway ??= createMockGateway({
  file: process.env.PAYMENTS_SNAPSHOT === "false" ? null : path.join(process.cwd(), "data", "mock-payments.json"),
}));

async function mirror(entry) {
  if (!entry) return entry;
  try {
    await connectDb();
    const { id, userId, replayed, ...rest } = entry;
    await LedgerEntry.updateOne({ entryId: id }, { $setOnInsert: { entryId: id, user: userId, ...rest } }, { upsert: true });
  } catch (err) {
    // The money already moved in the gateway; a failed audit copy must not fail the request.
    console.error("[payments] could not copy ledger entry to MongoDB", err.message);
  }
  return entry;
}

const mirrored = (method) => async (args) => mirror(await gateway[method](args));

export const payments = {
  getBalance: (userId) => gateway.getBalance(userId),
  listLedger: (userId, opts) => gateway.listLedger(userId, opts),
  getTotals: () => gateway.getTotals(),
  adjust: mirrored("adjust"),
  topUp: mirrored("topUp"),
  payout: mirrored("payout"),
  authorize: mirrored("authorize"),
  capture: mirrored("capture"),
  voidOrder: mirrored("voidOrder"),
};
