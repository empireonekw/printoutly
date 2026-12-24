import { cookies } from "next/headers";
import { after, NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { encrypt, randomId, safeEqual, verifyToken } from "@/lib/crypto";
import { etsyReady, finishSignIn } from "@/lib/etsy";
import { syncStaleStores } from "@/lib/etsySync";
import Store from "@/models/Store";

// Step 2: Etsy sends the seller back here with a one-time code.
export const GET = route(async (req) => {
  const back = (result) => NextResponse.redirect(new URL(`/stores?etsy=${result}`, process.env.APP_URL || req.url));
  const query = new URL(req.url).searchParams;
  const jar = await cookies();
  const pending = verifyToken(jar.get("printoutly_etsy")?.value, process.env.SESSION_SECRET);
  jar.set("printoutly_etsy", "", { path: "/api/etsy", maxAge: 0 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", process.env.APP_URL || req.url));
  if (!etsyReady()) return back("off");
  // The state must match the one we issued to this very user, or someone else started this sign-in.
  if (!pending?.state || pending.connect !== String(user._id) || !safeEqual(query.get("state") || "", pending.state)) return back("expired");
  if (!query.get("code")) return back(query.get("error") === "access_denied" ? "denied" : "failed");

  let shop, fields;
  try {
    ({ shop, fields } = await finishSignIn(query.get("code"), pending.verifier));
  } catch (err) {
    console.error("[etsy] sign-in failed:", err.message);
    return back("failed");
  }
  if (!shop) return back("noshop");

  const existing = await Store.findOne({ "etsy.shopId": shop.id });
  if (existing && String(existing.user) !== String(user._id)) return back("taken");
  if (existing) {
    // Reconnecting keeps the old position, so orders from the gap still arrive.
    await Store.updateOne({ _id: existing._id }, { $set: { ...fields, "etsy.syncedAt": new Date(0) } });
  } else {
    const now = new Date();
    const details = { ...fields, "etsy.shopId": shop.id, "etsy.connectedAt": now, "etsy.cursor": now, "etsy.syncedAt": now };
    const url = shop.url.slice(0, 200);
    try {
      // The same shop saved without its connection is repaired, not added twice.
      const unfinished = url && (await Store.findOneAndUpdate({ user: user._id, platform: "etsy", url, "etsy.shopId": { $exists: false } }, { $set: details }));
      if (!unfinished) {
        const store = new Store({ user: user._id, name: shop.name.slice(0, 80), platform: "etsy", url, secretEnc: encrypt(`whsec_${randomId(24)}`) });
        store.set(details);
        await store.save();
      }
    } catch (err) {
      if (err.code !== 11000) throw err;
      return back("taken");
    }
  }
  after(() => syncStaleStores(user._id));
  return back("connected");
});
