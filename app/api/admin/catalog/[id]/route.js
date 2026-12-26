import { logAdmin } from "@/lib/admin";
import { ApiError, int, objectId, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/format";
import { refreshPublicCatalog } from "@/lib/publicCatalog";
import CatalogItem from "@/models/CatalogItem";

export const PATCH = route(async (req, { id }) => {
  const admin = await requireUser("admin");
  const body = await readJson(req);
  const item = await CatalogItem.findById(objectId(id, "Catalog item"));
  if (!item) throw new ApiError(404, "Catalog item not found.");
  const before = [item.baseCents, item.shippingCents, item.suggestedCents];
  item.baseCents = int(body.baseCents, "Production price", { min: 1, max: 1_000_000 });
  item.shippingCents = int(body.shippingCents, "Shipping price", { min: 0, max: 1_000_000 });
  item.suggestedCents = int(body.suggestedCents, "Suggested price", { min: 1, max: 1_000_000 });
  const dearest = item.baseCents + Math.max(0, ...item.sizes.map((s) => s.extraCents));
  if (item.suggestedCents < dearest) throw new ApiError(400, `The suggested price must cover the largest size, which costs ${money(dearest)} to make.`);
  await item.save();
  refreshPublicCatalog();
  const after = [item.baseCents, item.shippingCents, item.suggestedCents];
  const changes = ["production", "shipping", "suggested"].map((n, i) => before[i] !== after[i] && `${n} ${money(before[i])} to ${money(after[i])}`).filter(Boolean);
  if (changes.length) await logAdmin(admin, `Changed prices of ${item.title}: ${changes.join(", ")}`);
  return { ok: true };
});
