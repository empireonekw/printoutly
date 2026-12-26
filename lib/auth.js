import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { connectDb } from "./db.js";
import { signToken, verifyToken } from "./crypto.js";
import { ApiError } from "./api.js";
import User from "../models/User.js";

const COOKIE = "printoutly_session";
const MAX_AGE = 60 * 60 * 24 * 7;
// Compared against when the email is unknown, so both paths take the same time.
const DUMMY_HASH = bcrypt.hashSync("printoutly-no-such-user", 11);

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return s;
}

export const hashPassword = (password) => bcrypt.hash(password, 11);

export async function verifyLogin(email, password) {
  await connectDb();
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) return null;
  // Only said after the right password, so it does not reveal which emails have accounts.
  if (user.suspendedAt) throw new ApiError(403, "This account is suspended. Contact Printoutly support.");
  return user;
}

export async function startSession(user) {
  const token = signToken({ uid: String(user._id), exp: Date.now() + MAX_AGE * 1000 }, secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

const readSession = async () => verifyToken((await cookies()).get(COOKIE)?.value, secret());

/** Valid cookie only, no database. Good enough to pick a button label, never for access control. */
export const hasSession = async () => Boolean(await readSession());

export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  await connectDb();
  const user = await User.findById(session.uid);
  if (!user || user.suspendedAt) return null;
  return user.sessionsFrom && session.exp - MAX_AGE * 1000 < user.sessionsFrom.getTime() ? null : user;
});

/** For route handlers. */
export async function requireUser(role) {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Log in to continue.");
  if (role && user.role !== role) throw new ApiError(403, "Your account cannot do this.");
  return user;
}

/** For pages. */
export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export const publicUser = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  businessName: u.businessName,
  role: u.role,
});
