import { ApiError, objectId, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { variantSku } from "@/lib/products";
import { platforms, signBody } from "@/lib/webhooks";
import { POST as receiveWebhook } from "@/app/api/webhooks/[platform]/route";
import Product from "@/models/Product";
import Store from "@/models/Store";

const BUYERS = [
  { name: "Maya Okafor", email: "maya@example.com", address: "18 Juniper Street", city: "Portland", country: "US" },
  { name: "Jonas Lindqvist", email: "jonas@example.com", address: "4 Hamngatan", city: "Gothenburg", country: "SE" },
  { name: "Priya Raman", email: "priya@example.com", address: "77 Camden Road", city: "London", country: "GB" },
  { name: "Leo Duarte", email: "leo@example.com", address: "210 Rua Augusta", city: "Lisbon", country: "PT" },
];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Builds a sample order exactly as the platform would send it, signs it and
// passes it through the real webhook handler, signature check included.
export const POST = route(async (_req, { id }) => {
  const user = await requireUser();
  const store = await Store.findOne({ _id: objectId(id, "Store"), user: user._id }).select("+secretEnc");
  if (!store) throw new ApiError(404, "Store not found.");
  const base = { user: user._id, archived: false, blocked: { $ne: true } };
  let products = await Product.find({ ...base, stores: store._id }).populate("catalogItem");
  if (!products.length) products = await Product.find(base).populate("catalogItem");
  if (!products.length) throw new ApiError(409, "Create a product first, then send a test order.");

  const product = pick(products);
  const body = JSON.stringify(
    platforms[store.platform].sample({
      id: Date.now(),
      customer: pick(BUYERS),
      lines: [
        {
          sku: variantSku(product, pick(product.colors), pick(product.catalogItem.sizes).name),
          quantity: 1 + Math.floor(Math.random() * 3),
          priceCents: product.retailCents,
        },
      ],
    })
  );
  const request = new Request(`http://internal/api/webhooks/${store.platform}?store=${store._id}`, {
    method: "POST",
    headers: { "content-type": "application/json", [platforms[store.platform].header]: signBody(body, decrypt(store.secretEnc)) },
    body,
  });
  return receiveWebhook(request, { params: Promise.resolve({ platform: store.platform }) });
});
