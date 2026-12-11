import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");
const COOKIE = "po_session";

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .sign(secret);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production" });
}
export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
export async function getUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const user = await db.user.findUnique({ where: { id: payload.uid as string } });
    if (!user || user.status === "SUSPENDED") return null;
    return user;
  } catch { return null; }
}
export async function requireUser(roles?: string[]) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}
export const homeFor = (role: string) => (role === "ADMIN" ? "/admin" : role === "CUSTOMER" ? "/account" : "/app/dashboard");
export const hash = (p: string) => bcrypt.hash(p, 10);
export const verify = (p: string, h: string) => bcrypt.compare(p, h);

/** The seller's active store (cookie-selected, else first). */
export async function activeStore(userId: string) {
  const sid = (await cookies()).get("po_store")?.value;
  const stores = await db.store.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  return { store: stores.find((s) => s.id === sid) ?? stores[0] ?? null, stores };
}
