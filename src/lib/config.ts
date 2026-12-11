/**
 * Platform-wide integration settings. The site owner enters these once in Admin → Integrations
 * (stored in the database); .env values are used as a fallback. Sellers never see them.
 */
import { db } from "./db";

const ENV: Record<string, string> = {
  "etsy.apiKey": "ETSY_API_KEY",
  "etsy.secret": "ETSY_SHARED_SECRET",
  "shopify.apiKey": "SHOPIFY_API_KEY",
  "shopify.secret": "SHOPIFY_API_SECRET",
  "printify.token": "PRINTIFY_API_TOKEN",
};
export const INTEGRATION_KEYS = Object.keys(ENV);

export async function cfg(key: string) {
  const row = await db.platformSetting.findUnique({ where: { key } });
  return row?.value || process.env[ENV[key]] || "";
}
export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

export async function channelsReady() {
  const [ek, sk, ss, pt] = await Promise.all([cfg("etsy.apiKey"), cfg("shopify.apiKey"), cfg("shopify.secret"), cfg("printify.token")]);
  return { etsy: !!ek, shopify: !!(sk && ss), woocommerce: true, printify: !!pt };
}
