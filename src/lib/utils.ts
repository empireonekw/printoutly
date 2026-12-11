export const money = (cents: number, currency = "USD") =>
  `${currency} ${(cents / 100).toFixed(2)}`;
export const usd = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export function parse<T>(s: string | null | undefined, fallback: T): T {
  try { return s ? (JSON.parse(s) as T) : fallback; } catch { return fallback; }
}
export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 48);
export const img = (id: string, w = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export const ORDER_STATUSES = [
  "ON_HOLD", "PAYMENT_NOT_RECEIVED", "IN_PRODUCTION", "READY_TO_SHIP", "SHIPPED", "DELIVERED", "CANCELED",
] as const;
export const statusLabel = (s: string) =>
  s.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
export const statusColor: Record<string, string> = {
  ON_HOLD: "bg-amber-100 text-amber-800",
  PAYMENT_NOT_RECEIVED: "bg-red-100 text-red-700",
  IN_PRODUCTION: "bg-sky-100 text-sky-800",
  READY_TO_SHIP: "bg-indigo-100 text-indigo-800",
  SHIPPED: "bg-violet-100 text-violet-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  CANCELED: "bg-gray-200 text-gray-600",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  DRAFT: "bg-gray-200 text-gray-700",
  UNPUBLISHED: "bg-amber-100 text-amber-800",
  REMOVED: "bg-red-100 text-red-700",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  SUSPENDED: "bg-red-100 text-red-700",
};
export type Color = { name: string; hex: string };
export type Layer =
  | { id: string; kind: "image"; src: string; x: number; y: number; w: number; rot: number }
  | { id: string; kind: "text"; text: string; x: number; y: number; size: number; color: string; font: string; rot: number };
export type Design = Record<string, Layer[]>; // print area -> layers
