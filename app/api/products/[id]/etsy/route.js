import { ApiError, objectId, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { sniffImage } from "@/lib/cloudinary";
import { canPublish } from "@/lib/etsy";
import { publishOptions, publishToEtsy } from "@/lib/etsyPublish";
import { rateLimit } from "@/lib/rateLimit";
import "@/models/CatalogItem";
import Product from "@/models/Product";
import Store from "@/models/Store";

const MAX_IMAGE = 4 * 1024 * 1024;

async function load(id, storeId) {
  const user = await requireUser();
  const product = await Product.findOne({ _id: objectId(id, "Product"), user: user._id, archived: false }).populate("catalogItem");
  if (!product) throw new ApiError(404, "Product not found.");
  if (product.blocked) throw new ApiError(409, "Printoutly took this product down, so it cannot be published.");
  const store = await Store.findOne({ _id: objectId(storeId, "Store"), user: user._id, "etsy.shopId": { $exists: true } });
  if (!store) throw new ApiError(404, "Store not found.");
  return { user, product, item: product.catalogItem, store };
}

export const GET = route(async (req, { id }) => {
  const { store } = await load(id, new URL(req.url).searchParams.get("store"));
  return publishOptions(store);
});

// Sends one photo per color, drawn in the browser from the same drawing the merchant sees.
export const POST = route(async (req, { id }) => {
  const { user, product, item, store } = await load(id, new URL(req.url).searchParams.get("store"));
  if (!canPublish(store)) throw new ApiError(409, "Reconnect this shop so Etsy lets us create listings.");
  rateLimit(`etsy-publish:${user._id}`, 30, 60 * 60_000);
  if (Number(req.headers.get("content-length")) > MAX_IMAGE * 10) throw new ApiError(413, "The product pictures are too large.");
  const form = await req.formData().catch(() => null);
  if (!form) throw new ApiError(400, "The product pictures are missing.");

  const price = Math.round(Number(form.get("price")) * 100) / 100;
  if (!(price >= 0.2 && price <= 50_000)) throw new ApiError(400, "Enter a price between 0.20 and 50,000.");
  const shippingProfileId = Number(form.get("shippingProfile"));
  if (!Number.isSafeInteger(shippingProfileId) || shippingProfileId < 1) throw new ApiError(400, "Choose a shipping profile.");

  const images = [];
  for (const color of product.colors) {
    const blob = form.get(`image:${color}`);
    if (!blob || typeof blob === "string") throw new ApiError(400, "The product pictures are missing.");
    if (blob.size > MAX_IMAGE) throw new ApiError(413, "The product pictures are too large.");
    if (sniffImage(Buffer.from(await blob.arrayBuffer())) !== "jpg") throw new ApiError(415, "The product pictures must be JPG.");
    images.push({ color, blob });
  }
  return publishToEtsy({ product, item, store, price, shippingProfileId, images });
});
