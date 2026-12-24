import { ApiError } from "./api.js";
import { canPublish, etsyCall } from "./etsy.js";
import { leadDays, listingInventory, listingText, taxonomyId, variationImages } from "./etsyListing.js";
import Product from "../models/Product.js";

/** What the publish form needs to know about the shop. */
export async function publishOptions(store) {
  if (!canPublish(store)) return { reconnect: true };
  const shop = `/shops/${store.etsy.shopId}`;
  const { currency_code } = await etsyCall(store._id, shop);
  const { results = [] } = await etsyCall(store._id, `${shop}/shipping-profiles`);
  return {
    currency: currency_code,
    profiles: results.filter((p) => !p.is_deleted).map((p) => ({ id: p.shipping_profile_id, title: p.title || "Shipping profile" })),
  };
}

/** Etsy wants to know how long making an item takes. Reuse the shop's matching profile, or add one. */
async function processingProfile(store, item) {
  const [min, max] = leadDays(item);
  const path = `/shops/${store.etsy.shopId}/readiness-state-definitions`;
  const find = async () => (await etsyCall(store._id, `${path}?limit=100`)).results
    ?.find((r) => r.readiness_state === "made_to_order" && r.min_processing_days === min && r.max_processing_days === max)?.readiness_state_id;
  const existing = await find();
  if (existing) return existing;
  try {
    return (await etsyCall(store._id, path, {
      method: "POST",
      form: { readiness_state: "made_to_order", min_processing_time: min, max_processing_time: max, processing_time_unit: "days" },
    })).readiness_state_id;
  } catch (err) {
    // Added a moment ago by another request.
    const again = err.etsyStatus === 409 && (await find());
    if (again) return again;
    throw err;
  }
}

const listingExists = (store, id) =>
  etsyCall(store._id, `/listings/${id}`).then((l) => l.state !== "removed", (err) => {
    if (err.etsyStatus === 404) return false;
    throw err;
  });

const running = (globalThis.__printoutlyEtsyPublish ??= new Set());

/**
 * Creates a draft listing: text, photos, then colors, sizes and SKUs.
 * If a step fails the draft is remembered, and trying again finishes that same draft.
 * images: [{ color, blob }], price: a number in the shop's currency.
 */
export async function publishToEtsy({ product, item, store, price, shippingProfileId, images }) {
  const { shopId } = store.etsy;
  const lock = `${product._id}:${shopId}`;
  if (running.has(lock)) throw new ApiError(409, "This product is already on its way to Etsy.");
  running.add(lock);
  try {
    // Read again inside the lock, so a second click sees what the first one did.
    let record = (await Product.findById(product._id)).etsy.find((e) => e.shopId === shopId);
    if (record && !(await listingExists(store, record.listingId))) {
      await Product.updateOne({ _id: product._id }, { $pull: { etsy: { shopId } } });
      record = null;
    }
    if (record?.done) throw new ApiError(409, "This product is already on Etsy. Delete the listing there if you want to send it again.");

    const readiness = await processingProfile(store, item);
    const text = listingText(product, item);
    const shared = { ...text, shipping_profile_id: shippingProfileId, taxonomy_id: taxonomyId(item), who_made: "i_did", when_made: "made_to_order", is_supply: false };
    let listingId = record?.listingId;
    if (listingId) {
      await etsyCall(store._id, `/shops/${shopId}/listings/${listingId}`, { method: "PATCH", form: shared });
    } else {
      const draft = await etsyCall(store._id, `/shops/${shopId}/listings`, {
        method: "POST",
        form: { ...shared, price, quantity: 999, readiness_state_id: readiness, type: "physical" },
      });
      listingId = draft.listing_id;
      await Product.updateOne({ _id: product._id }, { $push: { etsy: { shopId, listingId, done: false, at: new Date() } } });
    }

    const imageIds = {};
    for (const [i, { color, blob }] of images.entries()) {
      const body = new FormData();
      body.append("image", blob, `${color.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`);
      body.append("rank", String(i + 1));
      body.append("overwrite", "true");
      body.append("alt_text", `${text.title}, ${color}`.slice(0, 250));
      const image = await etsyCall(store._id, `/shops/${shopId}/listings/${listingId}/images`, { method: "POST", multipart: body });
      imageIds[color] = image.listing_image_id;
    }

    const inventory = await etsyCall(store._id, `/listings/${listingId}/inventory`, { method: "PUT", json: listingInventory(product, item, price, readiness) });
    const linked = variationImages(inventory, imageIds);
    if (linked.length) {
      // Nice to have: the photo changes with the color. The listing is complete without it.
      await etsyCall(store._id, `/shops/${shopId}/listings/${listingId}/variation-images`, { method: "POST", json: { variation_images: linked } })
        .catch((err) => console.error(`[etsy] photos not linked to colors on ${listingId}: ${err.message}`));
    }
    await Product.updateOne({ _id: product._id, "etsy.shopId": shopId }, { $set: { "etsy.$.done": true, "etsy.$.at": new Date() }, $addToSet: { stores: store._id } });
    return { listingId };
  } catch (err) {
    // Etsy explains what is wrong with a listing. Pass that on instead of a vague message.
    if (err.etsyMessage && [400, 403, 404, 409].includes(err.etsyStatus)) throw new ApiError(409, `Etsy said: ${err.etsyMessage}`);
    throw err;
  } finally {
    running.delete(lock);
  }
}
