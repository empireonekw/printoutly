"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Mode = "light" | "dark" | "system";
import { THEME_KEY as KEY } from "@/lib/theme";
const NEXT: Record<Mode, Mode> = { light: "dark", dark: "system", system: "light" };
const LABEL: Record<Mode, string> = { light: "Light theme", dark: "Dark theme", system: "Match system theme" };


function apply(mode: Mode) {
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export default function ThemeToggle({ className = "", variant = "default", withLabel = false }: { className?: string; variant?: "default" | "onDark"; withLabel?: boolean }) {
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    setMode(((localStorage.getItem(KEY) as Mode) || "system"));
    // enable color transitions only after the first paint
    requestAnimationFrame(() => document.documentElement.classList.add("theme-ready"));
  }, []);

  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mode]);

  const cycle = () => {
    const next = NEXT[mode ?? "system"];
    localStorage.setItem(KEY, next);
    setMode(next);
    apply(next);
  };

  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;
  const tone = variant === "onDark" ? "text-white/70 hover:bg-white/10 hover:text-white" : "text-ink-soft hover:bg-cream-dark hover:text-ink";
  const label = LABEL[mode ?? "system"];
  return (
    <button type="button" onClick={cycle} title={`${label} (click to change)`} aria-label={`${label}. Click to change theme.`}
      className={`inline-flex items-center gap-2 rounded-md transition ${withLabel ? "w-full px-3 py-2 text-sm" : "h-9 w-9 justify-center"} ${tone} ${className}`}>
      <Icon className="h-[18px] w-[18px] flex-none" suppressHydrationWarning />
      {withLabel && <span suppressHydrationWarning>{mode === "dark" ? "Dark mode" : mode === "light" ? "Light mode" : "System theme"}</span>}
    </button>
  );
}
