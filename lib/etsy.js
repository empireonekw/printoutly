import crypto from "node:crypto";
import { ApiError } from "./api.js";
import { decrypt, encrypt, hmac, safeEqual } from "./crypto.js";
import Store from "../models/Store.js";

/*
 * Etsy Open API v3: sign-in (OAuth 2 with PKCE), stored tokens, and the few calls we make.
 * Docs: https://developers.etsy.com/documentation/essentials/authentication
 */
const API = "https://api.etsy.com/v3";
// Read the shop and its orders, send tracking back, create draft listings. shops_w is only for the processing profile a listing needs.
const SCOPES = "shops_r shops_w transactions_r transactions_w listings_r listings_w";

export const etsyReady = () => Boolean(process.env.ETSY_API_KEY && process.env.ETSY_SHARED_SECRET);
export const etsyRedirectUri = () => `${(process.env.APP_URL || "").replace(/\/+$/, "")}/api/etsy/callback`;

const base64url = (bytes) => Buffer.from(bytes).toString("base64url");
export const newSignIn = () => ({ state: base64url(crypto.randomBytes(24)), verifier: base64url(crypto.randomBytes(32)) });

export function signInUrl({ state, verifier }) {
  const query = new URLSearchParams({
    response_type: "code",
    client_id: process.env.ETSY_API_KEY,
    redirect_uri: etsyRedirectUri(),
    scope: SCOPES,
    state,
    code_challenge: base64url(crypto.createHash("sha256").update(verifier).digest()),
    code_challenge_method: "S256",
  });
  // Etsy's docs separate scopes with %20, not "+".
  return `https://www.etsy.com/oauth/connect?${query.toString().replaceAll("+", "%20")}`;
}

async function send(path, { method = "GET", token, json, form, multipart } = {}) {
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: {
        "x-api-key": `${process.env.ETSY_API_KEY}:${process.env.ETSY_SHARED_SECRET}`,
        ...(token && { authorization: `Bearer ${token}` }),
        ...(json && { "content-type": "application/json" }),
      },
      body: json ? JSON.stringify(json) : form ? new URLSearchParams(form) : multipart,
      cache: "no-store",
      signal: AbortSignal.timeout(multipart ? 45_000 : 15_000),
    });
  } catch (err) {
    console.error(`[etsy] ${method} ${path.split("?")[0]} did not answer: ${err.message}`);
    throw new ApiError(409, "Etsy did not answer. Try again in a minute.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`[etsy] ${method} ${path.split("?")[0]} ${res.status}: ${data.error_description || data.error || "no details"}`);
    const err = new ApiError(409, res.status === 429 ? "Etsy is busy. Try again in a minute." : "Etsy refused the request. Try again in a minute.");
    err.etsyStatus = res.status;
    err.etsyMessage = String(data.error_description || data.error || "").slice(0, 300);
    throw err;
  }
  return data;
}

const tokenFields = (t) => ({
  "etsy.tokenEnc": encrypt(JSON.stringify({ access: t.access_token, refresh: t.refresh_token })),
  "etsy.tokenExpiresAt": new Date(Date.now() + t.expires_in * 1000),
  "etsy.needsReconnect": false,
});

/** Swaps the code Etsy sent back for tokens, and looks up which shop they belong to. */
export async function finishSignIn(code, verifier) {
  const tokens = await send("/public/oauth/token", {
    method: "POST",
    form: { grant_type: "authorization_code", client_id: process.env.ETSY_API_KEY, redirect_uri: etsyRedirectUri(), code, code_verifier: verifier },
  });
  const me = await send("/application/users/me", { token: tokens.access_token });
  if (!me.shop_id) return { shop: null };
  const shop = await send(`/application/shops/${me.shop_id}`, { token: tokens.access_token });
  return { shop: { id: me.shop_id, name: shop.shop_name || "Etsy shop", url: shop.url || "" }, fields: { ...tokenFields(tokens), "etsy.scopes": tokens.scope || SCOPES } };
}

/** Shops connected before publishing existed have to approve once more. */
export const canPublish = (store) => !store.etsy.needsReconnect && ["listings_r", "listings_w", "shops_w"].every((s) => store.etsy.scopes?.split(" ").includes(s));

// Two requests refreshing the same shop at once would trip over each other, so they share one.
const refreshing = (globalThis.__printoutlyEtsyRefresh ??= new Map());

async function accessToken(storeId) {
  const load = () => Store.findById(storeId).select("+etsy.tokenEnc");
  const store = await load();
  if (!store?.etsy?.tokenEnc || store.etsy.needsReconnect) throw new ApiError(409, "Reconnect this shop to Etsy first.");
  const { access, refresh } = JSON.parse(decrypt(store.etsy.tokenEnc));
  if (store.etsy.tokenExpiresAt > Date.now() + 60_000) return access;

  const key = String(storeId);
  if (!refreshing.has(key)) {
    refreshing.set(key, (async () => {
      try {
        const t = await send("/public/oauth/token", {
          method: "POST",
          form: { grant_type: "refresh_token", client_id: process.env.ETSY_API_KEY, refresh_token: refresh },
        });
        await Store.updateOne({ _id: storeId }, { $set: tokenFields({ refresh_token: refresh, ...t }) });
        return t.access_token;
      } catch (err) {
        if (![400, 401].includes(err.etsyStatus)) throw err;
        // Another server may have refreshed first. Only give up if the stored token is still ours.
        const now = await load();
        if (now?.etsy?.tokenEnc && now.etsy.tokenEnc !== store.etsy.tokenEnc) return JSON.parse(decrypt(now.etsy.tokenEnc)).access;
        await Store.updateOne({ _id: storeId }, { $set: { "etsy.needsReconnect": true } });
        throw new ApiError(409, "Etsy access has ended. Reconnect this shop.");
      } finally {
        refreshing.delete(key);
      }
    })());
  }
  return refreshing.get(key);
}

/** One signed-in call for a connected store. */
export async function etsyCall(storeId, path, options) {
  const token = await accessToken(storeId);
  try {
    return await send(`/application${path}`, { ...options, token });
  } catch (err) {
    // The seller removed our access on Etsy.
    if (err.etsyStatus === 401) {
      await Store.updateOne({ _id: storeId }, { $set: { "etsy.needsReconnect": true } });
      throw new ApiError(409, "Etsy access has ended. Reconnect this shop.");
    }
    throw err;
  }
}

/** Best effort: the store is being removed here either way. */
export async function revokeAccess(tokenEnc) {
  try {
    const { refresh } = JSON.parse(decrypt(tokenEnc));
    await send("/public/oauth/revoke", { method: "POST", form: { token: refresh, token_type_hint: "refresh_token", client_id: process.env.ETSY_API_KEY } });
  } catch (err) {
    console.error("[etsy] could not revoke access:", err.message);
  }
}

/** Carrier from the shape of the number. Etsy accepts "other" for anything else. */
export function carrierOf(tracking) {
  const t = tracking.replace(/\s/g, "").toUpperCase();
  if (/^1Z[A-Z0-9]{16}$/.test(t)) return "ups";
  if (/^9[1-5]\d{18,20}$/.test(t) || /^[A-Z]{2}\d{9}US$/.test(t)) return "usps";
  return "other";
}

/** Marks the Etsy order shipped. Returns a line for the order history; never throws. */
export async function sendTracking(order, tracking) {
  try {
    const store = await Store.findById(order.store);
    if (!store?.etsy?.shopId) return "Etsy not updated: the shop is no longer connected";
    await etsyCall(store._id, `/shops/${store.etsy.shopId}/receipts/${order.etsyReceiptId}/tracking`, {
      method: "POST",
      json: { tracking_code: tracking, carrier_name: carrierOf(tracking) },
    });
    return "Tracking sent to Etsy";
  } catch (err) {
    console.error(`[etsy] tracking for ${order.number} failed: ${err.message}`);
    return "Etsy could not be updated. Add the tracking number there by hand";
  }
}

/** Etsy's webhook signature: HMAC-SHA256 over "id.timestamp.body", keyed with the decoded whsec_ secret. */
export function verifyEtsyWebhook(raw, headers, secret, now = Date.now()) {
  const id = headers.get("webhook-id");
  const at = headers.get("webhook-timestamp");
  const given = headers.get("webhook-signature");
  if (!id || !at || !given || !secret || !(Math.abs(now / 1000 - Number(at)) <= 300)) return false;
  const expected = hmac(Buffer.from(secret.replace(/^whsec_/, ""), "base64"), `${id}.${at}.${raw}`);
  // The header can list several signatures, each optionally prefixed with a version ("v1,...").
  return given.split(/\s+/).some((s) => safeEqual(s.split(",").pop(), expected));
}
