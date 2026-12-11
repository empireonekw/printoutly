/**
 * Shopify OAuth (public app). Seller types their shop address, logs in on Shopify and clicks Install.
 * Platform keys come from Admin → Integrations (create a free app at partners.shopify.com).
 */
import crypto from "crypto";
import { appUrl, cfg } from "./config";

export const SHOPIFY_SCOPES = "read_products,write_products,read_orders,write_fulfillments";
export const shopifyRedirectUri = () => `${appUrl()}/api/integrations/shopify/callback`;

/** Accepts "mystore", "mystore.myshopify.com" or a full URL; returns "mystore.myshopify.com" or null. */
export function normalizeShop(input: string) {
  const s = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const host = s.includes(".") ? s : `${s}.myshopify.com`;
  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(host) ? host : null;
}

export async function installUrl(shop: string, state: string) {
  const p = new URLSearchParams({ client_id: await cfg("shopify.apiKey"), scope: SHOPIFY_SCOPES, redirect_uri: shopifyRedirectUri(), state });
  return `https://${shop}/admin/oauth/authorize?${p}`;
}

/** Verifies the HMAC Shopify adds to the callback query string. */
export async function verifyHmac(params: URLSearchParams) {
  const hmac = params.get("hmac") || "";
  const msg = [...params.entries()].filter(([k]) => k !== "hmac" && k !== "signature").sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("&");
  const digest = crypto.createHmac("sha256", await cfg("shopify.secret")).update(msg).digest("hex");
  return hmac.length === digest.length && crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(digest));
}

export async function exchangeShopifyCode(shop: string, code: string) {
  const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: await cfg("shopify.apiKey"), client_secret: await cfg("shopify.secret"), code }),
  });
  if (!res.ok) throw new Error(`Shopify token exchange failed: ${res.status}`);
  return (await res.json()) as { access_token: string; scope: string };
}

export async function shopInfo(shop: string, token: string) {
  const res = await fetch(`https://${shop}/admin/api/2024-10/shop.json`, { headers: { "X-Shopify-Access-Token": token } });
  if (!res.ok) return { name: shop.replace(".myshopify.com", "") };
  return ((await res.json()) as { shop: { name: string } }).shop;
}
