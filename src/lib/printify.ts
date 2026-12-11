/**
 * Printify API v1 client. The owner pastes a personal access token once in Admin → Integrations.
 * Docs: https://developers.printify.com/
 */
import { cfg } from "./config";
const API = "https://api.printify.com/v1";
export const printifyConfigured = async () => Boolean(await cfg("printify.token"));

export async function pf<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await cfg("printify.token");
  if (!token) throw new Error("Printify token is not set");
  const res = await fetch(`${API}${path}`, {
    ...init, cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "Printoutly", ...(init.headers || {}) },
  });
  if (!res.ok) throw new Error(`Printify ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export type PfBlueprint = { id: number; title: string; description: string; brand: string; model: string; images: string[] };
export type PfProvider = { id: number; title: string; location?: { city?: string; country?: string } };
export type PfVariant = { id: number; title: string; options: { color?: string; size?: string } };

export const listShops = () => pf<{ id: number; title: string; sales_channel: string }[]>("/shops.json");
export const listBlueprints = () => pf<PfBlueprint[]>("/catalog/blueprints.json");
export const blueprintProviders = (id: number) => pf<PfProvider[]>(`/catalog/blueprints/${id}/print_providers.json`);
export const providerVariants = (bp: number, pp: number) => pf<{ variants: PfVariant[] }>(`/catalog/blueprints/${bp}/print_providers/${pp}/variants.json`);
export const shopProducts = (shopId: number) => pf<{ data: { id: string; title: string; images: { src: string }[] }[] }>(`/shops/${shopId}/products.json?limit=50`);
export const submitOrder = (shopId: number, body: unknown) => pf(`/shops/${shopId}/orders.json`, { method: "POST", body: JSON.stringify(body) });
