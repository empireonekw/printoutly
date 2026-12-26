import { logAdmin } from "@/lib/admin";
import { ApiError, objectId, readJson, route, str } from "@/lib/api";
import { hashPassword, requireUser, startSession } from "@/lib/auth";
import { randomId } from "@/lib/crypto";
import User from "@/models/User";

const notSelf = (admin, user, what) => {
  if (admin._id.equals(user._id)) throw new ApiError(409, `You cannot ${what} your own account.`);
};

const ACTIONS = {
  async details({ user, body }) {
    const email = str(body.email, "Email", { max: 200 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "Enter a valid email address.");
    const before = user.email;
    user.name = str(body.name, "Name", { max: 80 });
    user.businessName = str(body.businessName, "Shop name", { max: 80, optional: true });
    user.email = email;
    return before === email ? "Edited the account details" : `Edited the account details, email changed from ${before} to ${email}`;
  },
  async note({ user, body }) {
    user.adminNote = str(body.note, "Note", { max: 2000, optional: true });
    return "Changed the private note";
  },
  async suspend({ admin, user, body }) {
    notSelf(admin, user, "suspend");
    if (user.suspendedAt) throw new ApiError(409, "This account is already suspended.");
    const reason = str(body.reason, "Reason", { max: 300 });
    user.suspendedAt = new Date();
    user.suspendReason = reason;
    return `Suspended the account: ${reason}`;
  },
  async restore({ user }) {
    if (!user.suspendedAt) throw new ApiError(409, "This account is not suspended.");
    user.suspendedAt = undefined;
    user.suspendReason = undefined;
    return "Restored the account";
  },
  async role({ admin, user, body }) {
    notSelf(admin, user, "change the role of");
    if (!["merchant", "admin"].includes(body.role)) throw new ApiError(400, "Unknown role.");
    user.role = body.role;
    return body.role === "admin" ? "Made this account an admin" : "Removed admin access";
  },
  async signout({ user }) {
    user.sessionsFrom = new Date();
    return "Signed the account out everywhere";
  },
  // Shown once to the admin, who passes it on. We only keep the hash.
  async password({ user, reply }) {
    reply.password = randomId(8);
    user.passwordHash = await hashPassword(reply.password);
    user.sessionsFrom = new Date();
    return "Set a new password";
  },
};

export const PATCH = route(async (req, { id }) => {
  const admin = await requireUser("admin");
  const body = await readJson(req);
  if (!Object.hasOwn(ACTIONS, String(body.action))) throw new ApiError(400, "Unknown action.");
  const user = await User.findById(objectId(id, "User"));
  if (!user) throw new ApiError(404, "User not found.");
  const reply = { ok: true };
  const text = await ACTIONS[body.action]({ admin, user, body, reply });
  try {
    await user.save();
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, "Another account already uses that email.");
    throw err;
  }
  // Ending your own sessions should not end the one you are using.
  if (admin._id.equals(user._id) && (body.action === "password" || body.action === "signout")) await startSession(user);
  await logAdmin(admin, text, user._id);
  return reply;
});
