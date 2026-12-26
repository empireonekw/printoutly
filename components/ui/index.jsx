"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";

const PATHS = {
  home: "M3 11l9-7 9 7v9h-6v-6H9v6H3z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  shirt: "M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z",
  store: "M4 9v11h16V9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-6h4v6",
  box: "M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8",
  wallet: "M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7a2 2 0 0 1 2-3h12v3M16 13h2",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 3.4a4 4 0 0 1 0 7.2M18.5 14.4A5 5 0 0 1 22 19v2",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",
  plus: "M12 5v14M5 12h14",
  menu: "M4 7h16M4 12h16M4 17h16",
  chevron: "M6 9l6 6 6-6",
  close: "M6 6l12 12M18 6L6 18",
  text: "M5 7V4h14v3M12 4v16M9 20h6",
  image: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01",
  shapes: "M4 13h7v7H4zM17 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 3l4 7H8z",
  undo: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12h-1",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  check: "M5 12l5 5 9-10",
  arrow: "M5 12h14M13 6l6 6-6 6",
  logout: "M9 4H4v16h5M15 8l4 4-4 4M19 12H9",
};

export function Icon({ name, size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const Logo = ({ className = "" }) => (
  <span className={`inline-flex items-center text-[1.35rem] font-extrabold tracking-tight ${className}`}>
    printoutly<span className="ml-0.5 mt-2.5 size-1.5 rounded-full bg-[#f0492e]" />
  </span>
);

export function Field({ label, hint, children, className = "", ...input }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children ? children(id) : <input id={id} className="field" {...input} />}
      {hint && <p className="mt-1.5 text-sm text-soft">{hint}</p>}
    </div>
  );
}

const TONES = {
  red: "bg-tomato-tint text-[#96230f]",
  yellow: "bg-marigold-tint text-[#6b4c00]",
  blue: "bg-cobalt-tint text-[#173da8]",
  green: "bg-brand-tint text-brand-dark",
  grey: "bg-mist text-soft",
};
export const Badge = ({ tone = "grey", children }) => (
  <span className={`inline-block rounded-[5px] px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>
);

export const PageHeader = ({ title, sub, children }) => (
  <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div>
      <h1 className="text-[2rem]">{title}</h1>
      {sub && <p className="mt-1.5 max-w-[60ch] text-soft">{sub}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </header>
);

export const Empty = ({ title, text, href, action, children }) => (
  <div className="rounded-tile bg-mist px-6 py-14 text-center">
    <h2 className="text-xl">{title}</h2>
    <p className="mx-auto mt-2 max-w-[46ch] text-soft">{text}</p>
    <div className="mt-5 flex justify-center gap-2">
      {href && <Link href={href} className="btn btn-primary">{action}</Link>}
      {children}
    </div>
  </div>
);

export function Modal({ open, onClose, title, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className={`modal m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-tile bg-white p-0 text-ink ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="text-2xl">{title}</h2>
            <button type="button" className="btn btn-quiet -mt-1 -mr-2" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const show = useCallback((text, tone = "ok") => {
    clearTimeout(timer.current);
    setToast({ text, tone });
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 7000 : 4000);
  }, []);
  return (
    <ToastContext value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center lg:bottom-6">
        {toast && (
          <p className={`rounded-ctl px-4 py-3 font-semibold text-white ${toast.tone === "error" ? "bg-tomato" : "bg-ink"}`}>{toast.text}</p>
        )}
      </div>
    </ToastContext>
  );
}

/** JSON fetch that throws an Error with the server's message. */
export async function api(path, method = "GET", body) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: body && !isForm ? { "content-type": "application/json" } : undefined,
      body: isForm ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}
