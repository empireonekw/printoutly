import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { authorizeUrl, normalizeSite } from "@/lib/woocommerce";

/** Seller enters their website → sent to their own WordPress login + Approve page. No platform keys needed. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=/app/stores", url));
  const site = normalizeSite(url.searchParams.get("site") || "");
  if (!site) return NextResponse.redirect(new URL("/app/stores?error=woo_address", url));
  return NextResponse.redirect(authorizeUrl(site, user.id));
}
