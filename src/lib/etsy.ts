/**
 * Etsy Open API v3 (OAuth 2.0 + PKCE). Sellers click Connect, log in on Etsy and click Allow.
 * The platform app key is entered once by the owner in Admin → Integrations.
 */
import crypto from "crypto";
import { db } from "./db";
import { appUrl, cfg } from "./config";

const API = "https://openapi.etsy.com/v3";
export const etsyConfigured = async () => Boolean(await cfg("etsy.apiKey"));
export const etsyRedirectUri = () => `${appUrl()}/api/integrations/etsy/callback`;
const headerKey = async () => `${await cfg("etsy.apiKey")}:${await cfg("etsy.secret")}`;

const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function pkce() {
  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  return { verifier, challenge, state: b64url(crypto.randomBytes(12)) };
}

export async function authorizeUrl(challenge: string, state: string) {
  const p = new URLSearchParams({
    response_type: "code", client_id: await cfg("etsy.apiKey"), redirect_uri: etsyRedirectUri(),
    scope: "listings_r listings_w shops_r transactions_r", state, code_challenge: challenge, code_challenge_method: "S256",
  });
  return `https://www.etsy.com/oauth/connect?${p}`;
}

export async function exchangeCode(code: string, verifier: string) {
  const res = await fetch("https://api.etsy.com/v3/public/oauth/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", client_id: await cfg("etsy.apiKey"), redirect_uri: etsyRedirectUri(), code, code_verifier: verifier }),
  });
  if (!res.ok) throw new Error(`Etsy token exchange failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
}

async function refresh(storeId: string, refreshToken: string) {
  const res = await fetch("https://api.etsy.com/v3/public/oauth/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: await cfg("etsy.apiKey"), refresh_token: refreshToken }),
  });
  if (!res.ok) throw new Error("Etsy token refresh failed");
  const t = (await res.json()) as { access_token: string; refresh_token: string };
  await db.store.update({ where: { id: storeId }, data: { accessToken: t.access_token, refreshToken: t.refresh_token } });
  return t.access_token;
}

type StoreLike = { id: string; accessToken: string | null; refreshToken: string | null; externalId: string | null };
export async function etsyFetch(store: StoreLike, path: string, init: RequestInit = {}): Promise<Response> {
  const key = await headerKey();
  const call = (token: string | null) => fetch(`${API}${path}`, { ...init, headers: { "x-api-key": key, Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
  let res = await call(store.accessToken);
  if (res.status === 401 && store.refreshToken) res = await call(await refresh(store.id, store.refreshToken));
  return res;
}

/** Etsy user id is the numeric prefix of the access token. */
export async function fetchShop(accessToken: string) {
  const userId = accessToken.split(".")[0];
  const res = await fetch(`${API}/application/users/${userId}/shops`, { headers: { "x-api-key": await headerKey(), Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error("Could not load Etsy shop");
  return (await res.json()) as { shop_id: number; shop_name: string };
}

/** Creates a draft physical listing on Etsy. Returns the listing id. */
export async function publishToEtsy(store: StoreLike, product: { title: string; description: string; tags: string; retailPrice: number }) {
  if (!(await etsyConfigured()) || !store.externalId) return null;
  const body = new URLSearchParams({
    quantity: "999", title: product.title.slice(0, 140), description: product.description || product.title,
    price: (product.retailPrice / 100).toFixed(2), who_made: "i_did", when_made: "made_to_order", taxonomy_id: "482",
    is_supply: "false", type: "physical", tags: product.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 13).join(","),
  });
  const res = await etsyFetch(store, `/application/shops/${store.externalId}/listings`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  if (!res.ok) throw new Error(`Etsy listing failed: ${await res.text()}`);
  return String(((await res.json()) as { listing_id: number }).listing_id);
}

/** Pull paid receipts (orders) from Etsy. */
export async function fetchReceipts(store: StoreLike) {
  const res = await etsyFetch(store, `/application/shops/${store.externalId}/receipts?was_paid=true&limit=50`);
  if (!res.ok) throw new Error("Could not load Etsy receipts");
  return (await res.json()) as { results: { receipt_id: number; name: string; buyer_email?: string; first_line?: string; city?: string; state?: string; zip?: string; country_iso?: string; transactions: { listing_id: number; quantity: number; price: { amount: number; divisor: number } }[] }[] };
}
