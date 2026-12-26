"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useToast } from "@/components/ui";

/** Runs one admin action: blocks double clicks, says how it went, then reloads the page's data. */
export function useAct() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function act(path, method, body, done) {
    setBusy(true);
    try {
      const reply = await api(`admin/${path}`, method, body);
      toast(typeof done === "function" ? done(reply) : done);
      router.refresh();
      return reply;
    } catch (err) {
      toast(err.message, "error");
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { act, busy };
}
