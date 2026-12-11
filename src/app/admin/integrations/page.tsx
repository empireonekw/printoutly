import { Printer } from "lucide-react";
import { cfg, appUrl, channelsReady } from "@/lib/config";
import { listShops } from "@/lib/printify";
import { etsyRedirectUri } from "@/lib/etsy";
import { shopifyRedirectUri } from "@/lib/shopify";
import { saveIntegrationKeys } from "@/app/actions/admin";
import ChannelMark from "@/components/ChannelMark";

export const metadata = { title: "Integrations" };
const mask = (v: string) => (v ? `${v.slice(0, 4)}••••••${v.slice(-3)}` : "");

export default async function Integrations({ searchParams }: { searchParams: Promise<{ imported?: string; error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const ready = await channelsReady();
  const [ek, es, sk, ss, pt] = await Promise.all(["etsy.apiKey", "etsy.secret", "shopify.apiKey", "shopify.secret", "printify.token"].map(cfg));
  let shops: { id: number; title: string; sales_channel: string }[] = []; let shopErr = "";
  if (ready.printify) { try { shops = await listShops(); } catch (e) { shopErr = (e as Error).message; } }
  const Status = ({ ok }: { ok: boolean }) => <span className={`badge ${ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{ok ? "On: sellers can connect" : "Off: shows “Coming soon”"}</span>;
  const Field = ({ name, label, value, secret }: { name: string; label: string; value: string; secret?: boolean }) => (
    <div>
      <label className="label">{label}</label>
      <input name={name} type={secret ? "password" : "text"} autoComplete={secret ? "new-password" : "off"} data-1p-ignore data-lpignore="true" placeholder={value ? `Saved: ${mask(value)} (leave blank to keep)` : "Paste here"} className="input" />
      {value && <label className="mt-1 flex items-center gap-1 text-xs text-ink-muted"><input type="checkbox" name={`clear:${name}`} className="accent-ink" /> Remove saved value</label>}
    </div>
  );
  const Copy = ({ v }: { v: string }) => <code className="block break-all rounded bg-cream px-2 py-1 text-xs">{v}</code>;
  return (
    <>
    <form id="pf-import" action="/api/integrations/printify/import" method="post" hidden />
    <form action={saveIntegrationKeys} className="max-w-4xl">
      <h1 className="page-title">Integrations</h1>
      <p className="mt-1 text-ink-soft">Set each one up <b>once</b> for your whole platform. After that, sellers just click Connect, log in to their Etsy or Shopify and click Allow. They never see these keys.</p>
      {sp.saved && <p className="mt-4 rounded-md bg-mint-light px-4 py-3 text-sm">Saved.</p>}
      {sp.imported && <p className="mt-4 rounded-md bg-mint-light px-4 py-3 text-sm">Imported {sp.imported} products from Printify into the catalog.</p>}
      {sp.error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{sp.error}</p>}

      <section className="card mt-6 p-6">
        <div className="flex flex-wrap items-center gap-3"><ChannelMark channel="ETSY" size={40} /><h2 className="text-xl font-black">Etsy</h2><Status ok={ready.etsy} /></div>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
          <li>Go to <b>etsy.com/developers</b> and click <b>Create a new app</b> (free; use your own Etsy account).</li>
          <li>Set the app&apos;s callback URL to: <Copy v={etsyRedirectUri()} /></li>
          <li>Copy the <b>Keystring</b> and <b>Shared secret</b> into the boxes below and click Save.</li>
        </ol>
        <div className="mt-4 grid gap-4 md:grid-cols-2"><Field name="etsy.apiKey" label="Keystring" value={ek} /><Field name="etsy.secret" label="Shared secret" value={es} secret /></div>
      </section>

      <section className="card mt-6 p-6">
        <div className="flex flex-wrap items-center gap-3"><ChannelMark channel="SHOPIFY" size={40} /><h2 className="text-xl font-black">Shopify</h2><Status ok={ready.shopify} /></div>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
          <li>Go to <b>partners.shopify.com</b> (free), open <b>Apps</b>, click <b>Create app</b>, then <b>Create manually</b>.</li>
          <li>App URL: <Copy v={appUrl()} /> Allowed redirection URL: <Copy v={shopifyRedirectUri()} /></li>
          <li>Copy the <b>Client ID</b> and <b>Client secret</b> below and click Save.</li>
        </ol>
        <div className="mt-4 grid gap-4 md:grid-cols-2"><Field name="shopify.apiKey" label="Client ID" value={sk} /><Field name="shopify.secret" label="Client secret" value={ss} secret /></div>
      </section>

      <section className="card mt-6 p-6">
        <div className="flex flex-wrap items-center gap-3"><ChannelMark channel="WOOCOMMERCE" size={40} /><h2 className="text-xl font-black">WooCommerce</h2><span className="badge bg-emerald-100 text-emerald-800">No setup needed</span></div>
        <p className="mt-2 text-sm text-ink-soft">Sellers type their website, log in to WordPress and click Approve. One requirement: Printoutly must be online with <b>https</b> (deployed), because WooCommerce sends the connection back to your site. It won&apos;t complete while running on localhost.</p>
      </section>

      <section className="card mt-6 p-6">
        <div className="flex flex-wrap items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-ink/10 bg-cream"><Printer className="h-5 w-5" /></span><h2 className="text-xl font-black">Printify (fulfillment)</h2><span className={`badge ${ready.printify ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{ready.printify ? "Connected" : "Not connected"}</span></div>
        <p className="mt-2 text-sm text-ink-soft">In Printify, open <b>My account</b>, then <b>Connections</b>, click <b>Generate</b> to create an API token, and paste it here.</p>
        <div className="mt-4 max-w-md"><Field name="printify.token" label="Personal access token" value={pt} secret /></div>
        {ready.printify && (shopErr ? <p className="mt-3 text-sm text-red-600">{shopErr}</p> : <p className="mt-3 text-sm">Your Printify shops: {shops.map((s) => `${s.title} (${s.sales_channel})`).join(", ") || "none"}</p>)}
      </section>

      <div className="sticky bottom-0 mt-6 flex justify-end border-t border-ink/10 bg-cream py-4"><button className="btn-primary px-10">Save</button></div>

      {ready.printify && (
        <section className="card mb-10 p-6">
          <h2 className="font-sans font-bold">Import catalog from Printify</h2>
          <div className="mt-3 flex items-end gap-3">
            <div><label className="label">How many products</label><input name="limit" form="pf-import" type="number" defaultValue={10} min={1} max={50} className="input w-28" /></div>
            <button form="pf-import" className="btn-outline">Import</button>
          </div>
        </section>
      )}
    </form>
    </>
  );
}
