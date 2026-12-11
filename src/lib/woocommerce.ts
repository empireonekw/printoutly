/**
 * WooCommerce "Authentication endpoint": the seller logs into their own WordPress and clicks Approve.
 * No platform keys are needed. WooCommerce POSTs the generated keys to our callback,
 * which must be reachable over HTTPS (i.e. once Printoutly is deployed online).
 */
import crypto from "crypto";
import { appUrl } from "./config";

const secret = () => process.env.AUTH_SECRET || "dev-secret";

export function normalizeSite(input: string) {
  let s = input.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try { const u = new URL(s); return `${u.protocol}//${u.host}${u.pathname.replace(/\/$/, "")}`; } catch { return null; }
}

/** Signed token we pass as WooCommerce's user_id so the callback knows which seller/site it belongs to. */
export function signState(userId: string, site: string) {
  const payload = Buffer.from(JSON.stringify({ u: userId, s: site, t: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
export function readState(token: string) {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expect = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  const v = JSON.parse(Buffer.from(payload, "base64url").toString()) as { u: string; s: string; t: number };
  return Date.now() - v.t < 60 * 60 * 1000 ? v : null;
}

export function authorizeUrl(site: string, userId: string) {
  const p = new URLSearchParams({
    app_name: "Printoutly", scope: "read_write", user_id: signState(userId, site),
    return_url: `${appUrl()}/app/stores?connected=woocommerce`, callback_url: `${appUrl()}/api/integrations/woocommerce/callback`,
  });
  return `${site}/wc-auth/v1/authorize?${p}`;
}
