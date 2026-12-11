import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUser } from "@/lib/auth";
import { exchangeShopifyCode, normalizeShop, shopInfo, verifyHmac } from "@/lib/shopify";
import { upsertChannelStore } from "@/lib/stores";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=/app/stores", url));
  const jar = await cookies();
  const saved = JSON.parse(jar.get("shopify_oauth")?.value || "{}");
  jar.delete("shopify_oauth");
  const shop = normalizeShop(url.searchParams.get("shop") || "");
  const code = url.searchParams.get("code");
  if (!shop || !code || shop !== saved.shop || url.searchParams.get("state") !== saved.state || !(await verifyHmac(url.searchParams)))
    return NextResponse.redirect(new URL("/app/stores?error=failed", url));
  try {
    const tok = await exchangeShopifyCode(shop, code);
    const info = await shopInfo(shop, tok.access_token);
    const store = await upsertChannelStore(user.id, "SHOPIFY", shop, info.name, { accessToken: tok.access_token });
    jar.set("po_store", store.id, { path: "/" });
    return NextResponse.redirect(new URL("/app/stores?connected=shopify", url));
  } catch {
    return NextResponse.redirect(new URL("/app/stores?error=failed", url));
  }
}
