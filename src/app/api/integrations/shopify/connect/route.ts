import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { getUser } from "@/lib/auth";
import { channelsReady } from "@/lib/config";
import { installUrl, normalizeShop } from "@/lib/shopify";

/** Seller enters their shop address → sent to Shopify's own login + Install page. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=/app/stores", url));
  if (!(await channelsReady()).shopify) return NextResponse.redirect(new URL("/app/stores?error=shopify_unavailable", url));
  const shop = normalizeShop(url.searchParams.get("shop") || "");
  if (!shop) return NextResponse.redirect(new URL("/app/stores?error=shopify_address", url));
  const state = crypto.randomBytes(12).toString("hex");
  (await cookies()).set("shopify_oauth", JSON.stringify({ state, shop }), { httpOnly: true, path: "/", maxAge: 600, sameSite: "lax" });
  return NextResponse.redirect(await installUrl(shop, state));
}
