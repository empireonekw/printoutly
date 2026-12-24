import { hmac, safeEqual } from "./crypto.js";

const cents = (v) => (v === undefined || v === null || v === "" ? undefined : Math.round(Number(v) * 100));
const join = (...parts) => parts.filter(Boolean).join(" ").trim();
// Etsy escapes quotes and ampersands in names and addresses.
const unescape = (v) => (typeof v === "string" ? v.replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&") : v);

/*
 * One adapter per platform: which header carries the base64 HMAC-SHA256 of the raw
 * body, how to read an order out of the payload, and how to build a sample one.
 */
export const platforms = {
  shopify: {
    label: "Shopify",
    header: "x-shopify-hmac-sha256",
    parse: (b) => ({
      externalOrderId: b.id,
      number: b.name,
      customer: {
        name: b.shipping_address?.name || join(b.customer?.first_name, b.customer?.last_name),
        email: b.email,
        address: b.shipping_address?.address1,
        city: b.shipping_address?.city,
        country: b.shipping_address?.country_code,
      },
      lines: b.line_items?.map((l) => ({ sku: l.sku, quantity: l.quantity, priceCents: cents(l.price) })),
    }),
    sample: ({ id, customer, lines }) => ({
      id,
      name: `#${String(id).slice(-4)}`,
      email: customer.email,
      shipping_address: { name: customer.name, address1: customer.address, city: customer.city, country_code: customer.country },
      line_items: lines.map((l) => ({ sku: l.sku, quantity: l.quantity, price: (l.priceCents / 100).toFixed(2) })),
    }),
  },
  woocommerce: {
    label: "WooCommerce",
    header: "x-wc-webhook-signature",
    parse: (b) => {
      const s = b.shipping?.address_1 ? b.shipping : b.billing;
      return {
        externalOrderId: b.id,
        number: b.number && `#${b.number}`,
        customer: {
          name: join(s?.first_name, s?.last_name),
          email: b.billing?.email,
          address: s?.address_1,
          city: s?.city,
          country: s?.country,
        },
        lines: b.line_items?.map((l) => ({ sku: l.sku, quantity: l.quantity, priceCents: cents(l.price) })),
      };
    },
    sample: ({ id, customer, lines }) => {
      const [first_name, ...rest] = customer.name.split(" ");
      const address = { first_name, last_name: rest.join(" "), address_1: customer.address, city: customer.city, country: customer.country };
      return {
        id,
        number: String(id).slice(-4),
        billing: { ...address, email: customer.email },
        shipping: address,
        line_items: lines.map((l) => ({ sku: l.sku, quantity: l.quantity, price: l.priceCents / 100 })),
      };
    },
  },
  etsy: {
    label: "Etsy",
    header: "x-printoutly-signature",
    parse: (b) => ({
      externalOrderId: b.receipt_id,
      number: b.receipt_id && `#${String(b.receipt_id).slice(-6)}`,
      customer: {
        name: unescape(b.name),
        email: b.buyer_email,
        address: unescape([b.first_line, b.second_line].filter(Boolean).join(", ")),
        city: unescape(join(b.city, b.state, b.zip)),
        country: b.country_iso,
      },
      lines: b.transactions?.map((t) => ({
        sku: t.sku,
        quantity: t.quantity,
        // We count in dollars. For other currencies the product's own price is used instead.
        priceCents: t.price && (t.price.currency_code ?? "USD") === "USD" ? Math.round((t.price.amount / t.price.divisor) * 100) : undefined,
      })),
    }),
    sample: ({ id, customer, lines }) => ({
      receipt_id: id,
      name: customer.name,
      buyer_email: customer.email,
      first_line: customer.address,
      city: customer.city,
      country_iso: customer.country,
      transactions: lines.map((l) => ({ sku: l.sku, quantity: l.quantity, price: { amount: l.priceCents, divisor: 100, currency_code: "USD" } })),
    }),
  },
};

export const signBody = (rawBody, secret) => hmac(secret, rawBody, "base64");
export const verifySignature = (rawBody, signature, secret) =>
  Boolean(signature) && safeEqual(signature, signBody(rawBody, secret));

const text = (v, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

/** Payload to a clean order, or null when it does not look like one. */
export function parseOrder(platform, body) {
  const o = platforms[platform].parse(body ?? {});
  if (!["string", "number"].includes(typeof o.externalOrderId) || !Array.isArray(o.lines) || !o.lines.length) return null;
  return {
    externalOrderId: String(o.externalOrderId).slice(0, 100),
    number: text(o.number, 40),
    customer: Object.fromEntries(Object.entries(o.customer).map(([k, v]) => [k, text(v)])),
    lines: o.lines.slice(0, 100),
  };
}
