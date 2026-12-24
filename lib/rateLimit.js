import { ApiError } from "./api.js";

const hits = (globalThis.__printoutlyHits ??= new Map());

export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.reset < now) return void hits.set(key, { n: 1, reset: now + windowMs });
  if (++entry.n > max) throw new ApiError(429, "Too many attempts. Wait a few minutes and try again.");
}
