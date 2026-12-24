import { hasSession } from "./auth.js";
import { CATALOG } from "./catalogData.js";
import { getPublicCatalog } from "./publicCatalog.js";

/** What every public page needs. Works without the database, and never returns an empty catalog. */
export async function getSiteData() {
  const [signedIn, items] = await Promise.all([hasSession(), getPublicCatalog()]);
  return { signedIn, items: items.length ? items : CATALOG, startHref: signedIn ? "/products/new" : "/register" };
}

