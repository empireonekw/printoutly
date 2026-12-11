import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { requireUser, activeStore } from "@/lib/auth";
import { saveStoreSettings } from "@/app/actions/seller";
import { parse } from "@/lib/utils";

export const metadata = { title: "Store settings" };
const TABS = [["name", "Store name"], ["shipFrom", "Ship from address"], ["orders", "Order settings"], ["branding", "Branding"], ["gift", "Gift messages"]];

export default async function Settings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { store } = await activeStore(user.id);
  const { tab = "name" } = await searchParams;
  if (!store) return <p>No store yet.</p>;
  type S = { shipFrom?: Record<string, string>; orderApproval?: string; tracking?: string; routing?: boolean; branding?: { color?: string; tagline?: string; insert?: boolean }; giftMessages?: boolean; giftMessage?: string; gpsr?: string };
  const s = parse<S>(store.settings, {});
  const Save = () => <div className="mt-6 flex justify-end gap-2 border-t border-ink/10 pt-5"><Link href="/app/settings" className="btn-outline">Cancel</Link><button className="btn-primary px-8">Save</button></div>;
  return (
    <div>
      <div className="flex items-center"><h1 className="page-title mr-auto">Store Settings</h1>{store.channel === "POPUP" && <a href={`/shop/${store.slug}`} target="_blank" className="btn-outline gap-2">Visit store <ExternalLink className="h-4 w-4" /></a>}</div>
      <div className="mt-6 flex gap-5 overflow-x-auto border-b border-ink/10">{TABS.map(([k, l]) => <Link key={k} href={`?tab=${k}`} className={tab === k ? "tab-active" : "tab"}>{l}</Link>)}</div>
      <form action={saveStoreSettings} className="mt-8 max-w-3xl">
        <input type="hidden" name="storeId" value={store.id} /><input type="hidden" name="section" value={tab} />
        {tab === "name" && (<>
          <h2 className="text-xl font-black">Store name</h2><p className="text-sm text-ink-soft">Your store name will be shown in the <b>ship from</b> field on shipping labels.</p>
          <label className="label mt-4">Type in your store name</label><input name="name" defaultValue={store.name} className="input max-w-md" />
          <h2 className="mt-10 text-xl font-black">General product safety regulation (GPSR) <span className="badge ml-2 bg-[#ffc89a] text-forest align-middle">Required in the EU</span></h2>
          <p className="text-sm text-ink-soft">To sell in the EU and Northern Ireland, merchants must meet GPSR requirements.</p>
          {[["EU", "EU (sell in the EU and Northern Ireland)", "We provide the necessary regulatory details to your customers."], ["NON_EU", "Non-EU (restrict sales in the EU and United Kingdom)", "The EU and UK will be removed from shipping profiles."]].map(([v, l, d]) => (
            <label key={v} className="mt-3 flex gap-3 rounded-md bg-cream-dark/60 p-4"><input type="radio" name="gpsr" value={v} defaultChecked={(s.gpsr ?? "EU") === v} className="mt-1 accent-ink" /><span><b className="font-medium">{l}</b><br /><span className="text-xs text-ink-muted">{d}</span></span></label>
          ))}
        </>)}
        {tab === "shipFrom" && (<>
          <h2 className="text-xl font-black">Ship from address</h2><p className="text-sm text-ink-soft">Used as the return address on shipping labels.</p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            {[["name", "Name"], ["address", "Address"], ["city", "City"], ["state", "State"], ["zip", "ZIP"], ["country", "Country"]].map(([k, l]) => <div key={k}><label className="label">{l}</label><input name={k} defaultValue={s.shipFrom?.[k] ?? ""} className="input" /></div>)}
          </div>
        </>)}
        {tab === "orders" && (<>
          <h2 className="text-xl font-black">Order approval</h2>
          {[["AUTOMATIC", "Automatic", "Orders are sent to production right away and charged to your wallet."], ["MANUAL", "Manual", "Orders wait on hold until you approve them."]].map(([v, l, d]) => (
            <label key={v} className="mt-3 flex gap-3 rounded-md bg-cream-dark/60 p-4"><input type="radio" name="orderApproval" value={v} defaultChecked={(s.orderApproval ?? "AUTOMATIC") === v} className="mt-1 accent-ink" /><span><b className="font-medium">{l}</b><br /><span className="text-xs text-ink-muted">{d}</span></span></label>
          ))}
          <h2 className="mt-8 text-xl font-black">Tracking notifications</h2>
          <select name="tracking" defaultValue={s.tracking ?? "AUTOMATIC"} className="input mt-3 max-w-xs"><option value="AUTOMATIC">Automatic</option><option value="MANUAL">Manual</option></select>
          <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" name="routing" defaultChecked={!!s.routing} className="h-4 w-4 accent-ink" /> Enable smart routing to the nearest print provider</label>
        </>)}
        {tab === "branding" && (<>
          <h2 className="text-xl font-black">Branding</h2><p className="text-sm text-ink-soft">Customize your pop-up store and packaging inserts.</p>
          <label className="label mt-4">Brand color</label><input type="color" name="color" defaultValue={s.branding?.color ?? "#1d2b22"} className="h-11 w-20 rounded border border-ink/15" />
          <label className="label mt-4">Store tagline</label><input name="tagline" defaultValue={s.branding?.tagline ?? ""} className="input" placeholder="Designed with love, printed on demand" />
          <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" name="insert" defaultChecked={!!s.branding?.insert} className="h-4 w-4 accent-ink" /> Include a branded thank-you insert in packages</label>
        </>)}
        {tab === "gift" && (<>
          <h2 className="text-xl font-black">Gift messages</h2>
          <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" name="giftMessages" defaultChecked={!!s.giftMessages} className="h-4 w-4 accent-ink" /> Allow customers to add a gift message</label>
          <label className="label mt-4">Default message</label><textarea name="giftMessage" defaultValue={s.giftMessage ?? ""} rows={4} className="input" />
        </>)}
        <Save />
      </form>
    </div>
  );
}
