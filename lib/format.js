const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (cents) => usd.format((cents || 0) / 100);
// Fixed locale and zone so server and browser render the same text.
export const day = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const dayTime = (d) =>
  new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export const ORDER_STATUS = {
  awaiting_payment: { label: "Needs funds", tone: "red" },
  ready: { label: "Ready to produce", tone: "yellow" },
  in_production: { label: "In production", tone: "blue" },
  shipped: { label: "Shipped", tone: "green" },
  delivered: { label: "Delivered", tone: "green" },
  cancelled: { label: "Cancelled", tone: "grey" },
};
export const PLATFORM = { shopify: "Shopify", etsy: "Etsy", woocommerce: "WooCommerce", manual: "Manual" };
