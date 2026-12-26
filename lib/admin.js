import { notFound } from "next/navigation";
import { requirePageUser } from "./auth.js";
import AdminLog from "../models/AdminLog.js";

export const PAGE_SIZE = 25;
export const DAY = 86_400_000;

/** For admin pages. Everyone else gets "page not found", so the panel does not announce itself. */
export async function requireAdminPage() {
  const user = await requirePageUser();
  if (user.role !== "admin") notFound();
  return user;
}

export const logAdmin = (admin, text, user = null) => AdminLog.create({ admin: admin._id, adminName: admin.name, user, text });

/** Reads ?q=, ?page= and one filter out of the address, ignoring anything odd. */
export async function readQuery(searchParams, filter, allowed) {
  const raw = await searchParams;
  const one = (k) => (typeof raw[k] === "string" ? raw[k].trim() : "");
  const page = Math.min(Math.max(Number.parseInt(one("page"), 10) || 1, 1), 100_000);
  return { q: one("q").slice(0, 100), page, [filter]: allowed.includes(one(filter)) ? one(filter) : "" };
}

/** Plain text to a case-insensitive "contains" search. */
export const contains = (q) => ({ $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" });

export async function paged(Model, where, page, build) {
  const total = await Model.countDocuments(where);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const at = Math.min(page, pages);
  return { total, pages, page: at, rows: await build(Model.find(where)).skip((at - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean() };
}
