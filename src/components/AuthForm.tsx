"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { login, signup, type FormState } from "@/app/actions/auth";

export default function AuthForm({ mode, next = "", role = "SELLER" }: { mode: "login" | "signup"; next?: string; role?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : signup, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="mx-auto w-full max-w-sm space-y-5">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="role" value={role} />
      <button type="button" disabled title="Add Google OAuth credentials to enable" className="btn-outline w-full py-3 text-base">
        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Continue with Google
      </button>
      <button type="button" disabled title="Add Apple sign-in credentials to enable" className="btn-outline w-full py-3 text-base">
        <svg width="16" height="18" viewBox="0 0 384 512"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>
        Continue with Apple
      </button>
      <div className="flex items-center gap-4 text-xs text-ink-muted"><span className="h-px flex-1 bg-ink/20" />OR<span className="h-px flex-1 bg-ink/20" /></div>
      {mode === "signup" && (
        <div><label className="label">Full name</label><input name="name" className="input py-3" autoComplete="name" /></div>
      )}
      <div><label className="label">Email</label><input name="email" type="email" required className="input py-3" autoComplete="email" /></div>
      <div>
        <label className="label">Password</label>
        <div className="relative">
          <input name="password" type={show ? "text" : "password"} required className="input py-3 pr-11" autoComplete={mode === "login" ? "current-password" : "new-password"} />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-muted">{show ? "Hide" : "Show"}</button>
        </div>
      </div>
      {mode === "signup" && (
        <label className="flex items-start gap-3 text-sm text-ink-soft">
          <input type="checkbox" name="updates" className="mt-1 h-4 w-4 accent-ink" />
          <span>I want to receive updates and helpful guides via email from Printoutly.<br /><i className="text-ink-muted">You can unsubscribe at any time.</i></span>
        </label>
      )}
      {state?.error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full py-3 text-base">{pending ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}</button>
      <p className="text-center text-sm text-ink-soft">
        {mode === "login" ? <>New to Printoutly? <Link className="font-semibold underline" href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Sign up</Link></>
          : <>Already have an account? <Link className="font-semibold underline" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Log in</Link></>}
      </p>
    </form>
  );
}
