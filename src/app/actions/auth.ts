"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, hash, verify, homeFor } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export type FormState = { error?: string } | undefined;

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const next = String(fd.get("next") || "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verify(password, user.passwordHash))) return { error: "Incorrect email or password." };
  if (user.status === "SUSPENDED") return { error: "This account has been suspended. Contact support." };
  await createSession(user.id);
  redirect(next.startsWith("/") ? next : homeFor(user.role));
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const role = fd.get("role") === "CUSTOMER" ? "CUSTOMER" : "SELLER";
  const next = String(fd.get("next") || "");
  const name = String(fd.get("name") || "").trim() || email.split("@")[0];
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists." };
  const user = await db.user.create({ data: { email, name, passwordHash: await hash(password), role } });
  if (role === "SELLER") {
    let slug = slugify(`${name}-store`) || "store";
    if (await db.store.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.store.create({ data: { userId: user.id, name: `${name}'s Store`, slug, channel: "POPUP" } });
  }
  await createSession(user.id);
  redirect(next.startsWith("/") ? next : homeFor(role));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
