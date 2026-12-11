import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUser } from "@/lib/auth";
import { exchangeCode, fetchShop } from "@/lib/etsy";
import { upsertChannelStore } from "@/lib/stores";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=/app/stores", url));
  const jar = await cookies();
  const saved = JSON.parse(jar.get("etsy_oauth")?.value || "{}");
  jar.delete("etsy_oauth");
  if (url.searchParams.get("error")) return NextResponse.redirect(new URL("/app/stores?error=canceled", url));
  const code = url.searchParams.get("code");
  if (!code || url.searchParams.get("state") !== saved.state) return NextResponse.redirect(new URL("/app/stores?error=failed", url));
  try {
    const tok = await exchangeCode(code, saved.verifier);
    const shop = await fetchShop(tok.access_token);
    const store = await upsertChannelStore(user.id, "ETSY", String(shop.shop_id), shop.shop_name, { accessToken: tok.access_token, refreshToken: tok.refresh_token });
    jar.set("po_store", store.id, { path: "/" });
    return NextResponse.redirect(new URL("/app/stores?connected=etsy", url));
  } catch {
    return NextResponse.redirect(new URL("/app/stores?error=failed", url));
  }
}
