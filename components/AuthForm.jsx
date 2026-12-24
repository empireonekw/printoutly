"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Field } from "@/components/ui";

export default function AuthForm({ mode }) {
  const signup = mode === "register";
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`auth/${mode}`, "POST", Object.fromEntries(new FormData(e.currentTarget)));
      router.push("/overview");
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl">{signup ? "Open your shop" : "Log in"}</h1>
      <p className="mt-2 text-soft">
        {signup ? "Already have an account? " : "New to Printoutly? "}
        <Link href={signup ? "/login" : "/register"} className="link text-ink">{signup ? "Log in" : "Open a shop"}</Link>
      </p>
      <form method="post" onSubmit={submit} className="mt-8 space-y-5">
        {signup && (
          <>
            <Field label="Your name" name="name" autoComplete="name" required maxLength={80} />
            <Field label="Shop name (optional)" name="businessName" autoComplete="organization" maxLength={80} />
          </>
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" required minLength={signup ? 8 : undefined} maxLength={72} autoComplete={signup ? "new-password" : "current-password"} hint={signup ? "At least 8 characters." : undefined} />
        {error && <p role="alert" className="rounded-ctl bg-tomato-tint px-3 py-2.5 font-semibold text-[#96230f]">{error}</p>}
        <button className="btn btn-primary btn-lg w-full" disabled={busy}>{busy ? "One moment" : signup ? "Create account" : "Log in"}</button>
      </form>
    </>
  );
}
