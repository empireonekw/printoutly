"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";

const LEARN = [
  ["/how-it-works", "How Printoutly works", "Four steps, costs and a profit calculator"],
  ["/print-on-demand", "Print on demand 101", "What it is and whether it suits you"],
  ["/resources", "Resource center", "Short guides for selling your designs"],
];

export default function HeaderNav({ signedIn }) {
  const [open, setOpen] = useState(null); // "learn" on wide screens, "all" on phones
  const root = useRef(null);
  const closing = useRef(null);
  const close = () => setOpen(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e) => !root.current.contains(e.target) && setOpen(null);
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => () => clearTimeout(closing.current), []);

  const mouse = (fn) => (e) => e.pointerType === "mouse" && fn();
  const learn = LEARN.map(([href, title, text]) => (
    <li key={href}>
      <Link href={href} onClick={close} className="block rounded-ctl px-3 py-2.5 hover:bg-mist">
        <span className="block text-base font-bold">{title}</span>
        <span className="block text-sm text-soft">{text}</span>
      </Link>
    </li>
  ));

  return (
    <nav ref={root} aria-label="Main" className="flex items-center gap-1 sm:gap-2"
      onKeyDown={(e) => { if (e.key === "Escape" && open) { root.current.querySelector(`[data-menu="${open}"]`)?.focus(); close(); } }}
      onBlur={(e) => { if (e.relatedTarget && !root.current.contains(e.relatedTarget)) close(); }}>
      <Link href="/browse" className="btn btn-quiet hidden md:inline-flex">Catalog</Link>
      <div className="relative hidden md:block"
        onPointerEnter={mouse(() => { clearTimeout(closing.current); setOpen("learn"); })}
        onPointerLeave={mouse(() => { closing.current = setTimeout(close, 180); })}>
        <button type="button" data-menu="learn" aria-expanded={open === "learn"} aria-controls="learn-menu" className={`btn btn-quiet gap-1 ${open === "learn" ? "bg-mist" : ""}`}
          // Hovering has already opened it for a mouse, so only keyboard and touch toggle it shut.
          onClick={(e) => setOpen(open === "learn" && e.nativeEvent.pointerType !== "mouse" ? null : "learn")}>
          How it works<Icon name="chevron" size={16} />
        </button>
        {open === "learn" && (
          <div className="absolute top-full left-0 w-80 pt-2">
            <ul id="learn-menu" className="step-rise rounded-tile border border-ink bg-white p-2">{learn}</ul>
          </div>
        )}
      </div>
      <Link href="/#pricing" className="btn btn-quiet hidden md:inline-flex">Pricing</Link>
      {signedIn ? (
        <Link href="/overview" className="btn btn-primary">{/* Short on phones so the menu button fits. */}<span className="sm:hidden">Dashboard</span><span className="hidden sm:inline">Go to dashboard</span></Link>
      ) : (
        <>
          <Link href="/login" className="btn btn-quiet hidden sm:inline-flex">Log in</Link>
          <Link href="/register" className="btn btn-primary">Open a shop</Link>
        </>
      )}
      <button type="button" data-menu="all" aria-label="Menu" aria-expanded={open === "all"} aria-controls="all-menu" onClick={() => setOpen(open === "all" ? null : "all")} className="btn btn-quiet -mr-2 md:hidden">
        <Icon name={open === "all" ? "close" : "menu"} size={24} />
      </button>
      {open === "all" && (
        <ul id="all-menu" className="step-rise absolute inset-x-0 top-full max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-ink bg-white p-3 md:hidden">
          <li><Link href="/browse" onClick={close} className="block rounded-ctl px-3 py-2.5 text-base font-bold hover:bg-mist">Catalog</Link></li>
          {learn}
          <li><Link href="/#pricing" onClick={close} className="block rounded-ctl px-3 py-2.5 text-base font-bold hover:bg-mist">Pricing</Link></li>
          {!signedIn && <li className="sm:hidden"><Link href="/login" onClick={close} className="block rounded-ctl px-3 py-2.5 text-base font-bold hover:bg-mist">Log in</Link></li>}
        </ul>
      )}
    </nav>
  );
}
