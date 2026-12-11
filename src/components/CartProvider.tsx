"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { CartLine } from "@/app/actions/shop";

type Ctx = { lines: CartLine[]; add: (l: CartLine) => void; set: (lines: CartLine[]) => void; count: number };
const C = createContext<Ctx>({ lines: [], add: () => {}, set: () => {}, count: 0 });
export const useCart = () => useContext(C);

export default function CartProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const key = `po_cart_${slug}`;
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => { try { setLines(JSON.parse(localStorage.getItem(key) || "[]")); } catch { /* ignore */ } }, [key]);
  const set = (l: CartLine[]) => { setLines(l); try { localStorage.setItem(key, JSON.stringify(l)); } catch { /* ignore */ } };
  const add = (l: CartLine) => {
    const i = lines.findIndex((x) => x.productId === l.productId && x.color === l.color && x.size === l.size);
    set(i >= 0 ? lines.map((x, j) => (j === i ? { ...x, quantity: x.quantity + l.quantity } : x)) : [...lines, l]);
  };
  return <C.Provider value={{ lines, add, set, count: lines.reduce((s, l) => s + l.quantity, 0) }}>{children}</C.Provider>;
}

export function CartCount() {
  const { count } = useCart();
  return <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-paper">{count}</span>;
}
