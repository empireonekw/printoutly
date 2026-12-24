import { ApiError, readJson, route, str } from "@/lib/api";
import { publicUser, startSession, verifyLogin } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";

export const POST = route(async (req) => {
  const body = await readJson(req);
  const email = str(body.email, "Email");
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  if (!password) throw new ApiError(400, "Password is required.");
  rateLimit(`login:${email.toLowerCase()}`, 10, 10 * 60_000);
  const user = await verifyLogin(email, password);
  if (!user) throw new ApiError(401, "Email or password is incorrect.");
  await startSession(user);
  return { user: publicUser(user) };
});
