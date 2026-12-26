import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/*
 * Mock payment gateway. All money is integer cents.
 *
 * Every account has two buckets:
 *   available  spendable balance
 *   held       reserved for orders that are not in production yet
 *
 * Two-step order billing:
 *   authorize  available -> held     (order received)
 *   capture    held -> gone          (order sent to production)
 *   void       held -> available, or a refund when already captured
 *
 * Each mutation runs synchronously, so two requests can never interleave inside one.
 * A Stripe gateway only has to implement the same async methods.
 */

export class PaymentError extends Error {
  constructor(code, message, status = 402) {
    super(message);
    this.code = code;
    this.status = status;
    this.extra = { code };
  }
}

export function createMockGateway({ file = null } = {}) {
  let state = { accounts: {}, holds: {}, entries: [], idempotency: {} };

  if (file && fs.existsSync(/* turbopackIgnore: true */ file)) state = JSON.parse(fs.readFileSync(/* turbopackIgnore: true */ file, "utf8"));

  function persist() {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state));
    try {
      fs.renameSync(tmp, file);
    } catch {
      // Windows can briefly lock the target (antivirus, indexer): fall back to a plain copy.
      fs.copyFileSync(tmp, file);
    }
  }

  const account = (userId) => (state.accounts[userId] ??= { available: 0, held: 0 });

  function assertAmount(cents) {
    if (!Number.isSafeInteger(cents) || cents <= 0) {
      throw new PaymentError("invalid_amount", "Amount must be a positive number of cents.", 400);
    }
  }

  function record(userId, type, amountCents, { orderId = null, memo = "" } = {}) {
    const a = account(userId);
    const entry = {
      id: `le_${crypto.randomBytes(9).toString("hex")}`,
      userId,
      type,
      amountCents,
      availableAfter: a.available,
      heldAfter: a.held,
      orderId,
      memo,
      at: new Date().toISOString(),
    };
    state.entries.push(entry);
    return entry;
  }

  /** Replays the first result for a repeated key; rejects a key reused for something else. */
  function once(userId, key, fingerprint, run) {
    if (typeof key !== "string" || !key || key.length > 200) {
      throw new PaymentError("missing_idempotency_key", "An idempotency key is required.", 400);
    }
    const id = `${userId}:${key}`;
    const seen = state.idempotency[id];
    if (seen) {
      if (seen.fingerprint !== fingerprint) {
        throw new PaymentError("idempotency_conflict", "This idempotency key was already used for a different request.", 409);
      }
      return { ...state.entries.find((e) => e.id === seen.entryId), replayed: true };
    }
    const entry = run();
    state.idempotency[id] = { fingerprint, entryId: entry.id };
    persist();
    return { ...entry, replayed: false };
  }

  return {
    async getBalance(userId) {
      const { available, held } = state.accounts[userId] ?? { available: 0, held: 0 };
      return { available, held, currency: "USD" };
    },

    /** All wallets together, for the admin panel. */
    async getTotals() {
      const all = Object.values(state.accounts);
      return { available: all.reduce((n, a) => n + a.available, 0), held: all.reduce((n, a) => n + a.held, 0) };
    },

    /** A correction by an admin. Negative takes money out, never below zero. */
    async adjust({ userId, amountCents, memo, idempotencyKey }) {
      assertAmount(Math.abs(amountCents));
      return once(userId, idempotencyKey, `adjust:${amountCents}`, () => {
        const a = account(userId);
        if (a.available + amountCents < 0) throw new PaymentError("insufficient_funds", "That is more than the available balance.");
        a.available += amountCents;
        return record(userId, "adjustment", amountCents, { memo });
      });
    },

    async topUp({ userId, amountCents, idempotencyKey }) {
      assertAmount(amountCents);
      return once(userId, idempotencyKey, `topup:${amountCents}`, () => {
        account(userId).available += amountCents;
        return record(userId, "topup", amountCents, { memo: "Wallet top-up" });
      });
    },

    async payout({ userId, amountCents, idempotencyKey }) {
      assertAmount(amountCents);
      return once(userId, idempotencyKey, `payout:${amountCents}`, () => {
        const a = account(userId);
        if (a.available < amountCents) {
          throw new PaymentError("insufficient_funds", "That is more than your available balance.");
        }
        a.available -= amountCents;
        return record(userId, "payout", -amountCents, { memo: "Payout to bank" });
      });
    },

    async authorize({ userId, orderId, amountCents, memo, idempotencyKey }) {
      assertAmount(amountCents);
      return once(userId, idempotencyKey, `hold:${orderId}:${amountCents}`, () => {
        if (state.holds[orderId]) throw new PaymentError("already_authorized", "This order already has a hold.", 409);
        const a = account(userId);
        if (a.available < amountCents) {
          throw new PaymentError("insufficient_funds", "Your wallet balance does not cover this order.");
        }
        a.available -= amountCents;
        a.held += amountCents;
        state.holds[orderId] = { userId, amountCents, status: "held", memo };
        return record(userId, "hold", -amountCents, { orderId, memo });
      });
    },

    async capture({ userId, orderId, idempotencyKey }) {
      return once(userId, idempotencyKey, `capture:${orderId}`, () => {
        const hold = state.holds[orderId];
        if (!hold || hold.userId !== userId || hold.status !== "held") {
          throw new PaymentError("no_hold", "There is no active hold to charge for this order.", 409);
        }
        account(userId).held -= hold.amountCents;
        hold.status = "captured";
        return record(userId, "capture", -hold.amountCents, { orderId, memo: hold.memo });
      });
    },

    /** Gives the money back whatever stage the order is in. Returns null when nothing was held. */
    async voidOrder({ userId, orderId, idempotencyKey }) {
      const existing = state.holds[orderId];
      if (!existing || existing.userId !== userId) return null;
      return once(userId, idempotencyKey, `void:${orderId}`, () => {
        const a = account(userId);
        const wasHeld = existing.status === "held";
        if (wasHeld) a.held -= existing.amountCents;
        a.available += existing.amountCents;
        existing.status = wasHeld ? "released" : "refunded";
        return record(userId, wasHeld ? "release" : "refund", existing.amountCents, { orderId, memo: existing.memo });
      });
    },

    async listLedger(userId, { limit = 100 } = {}) {
      return state.entries.filter((e) => e.userId === userId).slice(-limit).reverse();
    },
  };
}
