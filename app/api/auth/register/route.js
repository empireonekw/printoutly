import { ApiError, readJson, route, str } from "@/lib/api";
import { hashPassword, publicUser, startSession } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { rateLimit } from "@/lib/rateLimit";
import User from "@/models/User";

export const POST = route(async (req) => {
  rateLimit(`register:${req.headers.get("x-forwarded-for") || "local"}`, 20, 15 * 60_000);
  const body = await readJson(req);
  const name = str(body.name, "Your name", { max: 80 });
  const businessName = str(body.businessName, "Shop name", { max: 80, optional: true });
  const email = str(body.email, "Email", { max: 200 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "Enter a valid email address.");
  if (typeof body.password !== "string" || body.password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters.");
  }
  if (Buffer.byteLength(body.password) > 72) throw new ApiError(400, "Password must be under 72 characters.");
  await connectDb();
  let user;
  try {
    // Role is never read from the request: the first admin comes from the seed script, others from the admin panel.
    user = await User.create({ name, businessName, email, passwordHash: await hashPassword(body.password) });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, "That email already has an account. Log in instead.");
    throw err;
  }
  await startSession(user);
  await sendMail({ to: email, subject: "Welcome to Printoutly", text: "Your workspace is ready." });
  return { user: publicUser(user) };
});
