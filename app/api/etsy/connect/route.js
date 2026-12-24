import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { signToken } from "@/lib/crypto";
import { etsyReady, newSignIn, signInUrl } from "@/lib/etsy";

const MINUTES = 15;

// Step 1: remember who is connecting, then send them to Etsy to approve.
export const GET = route(async (req) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", process.env.APP_URL || req.url));
  if (!etsyReady()) return NextResponse.redirect(new URL("/stores?etsy=off", process.env.APP_URL || req.url));
  const signIn = newSignIn();
  const token = signToken({ connect: String(user._id), ...signIn, exp: Date.now() + MINUTES * 60_000 }, process.env.SESSION_SECRET);
  (await cookies()).set("printoutly_etsy", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/etsy",
    maxAge: MINUTES * 60,
  });
  return NextResponse.redirect(signInUrl(signIn));
});
