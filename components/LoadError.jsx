"use client";

import { useTransition } from "react";

export default function LoadError({ retry }) {
  const [pending, start] = useTransition();
  return (
    <div role="alert" className="rounded-tile bg-mist px-6 py-14 text-center">
      <h1 className="text-2xl">This page did not load</h1>
      <p className="mx-auto mt-2 max-w-[46ch] text-soft">We could not reach your data. Check your connection, then try again.</p>
      <button className="btn btn-primary mt-5" disabled={pending} onClick={() => start(() => retry())}>{pending ? "Trying again" : "Try again"}</button>
    </div>
  );
}
