import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUser } from "@/lib/auth";
import { authorizeUrl, etsyConfigured, pkce } from "@/lib/etsy";

/** Seller clicks "Connect Etsy" → sent to Etsy's own login + Allow page. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=/app/stores", url));
  if (!(await etsyConfigured())) return NextResponse.redirect(new URL("/app/stores?error=etsy_unavailable", url));
  const { verifier, challenge, state } = pkce();
  (await cookies()).set("etsy_oauth", JSON.stringify({ verifier, state }), { httpOnly: true, path: "/", maxAge: 600, sameSite: "lax" });
  return NextResponse.redirect(await authorizeUrl(challenge, state));
}
