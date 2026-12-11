import { Music2, PenLine, Store } from "lucide-react";
const MARKS: Record<string, [React.ReactNode, string, string]> = {
  ETSY: ["Etsy", "#f1641e", "#fff"],
  SHOPIFY: ["S", "#5e8e3e", "#fff"],
  WOOCOMMERCE: ["Woo", "#7f54b3", "#fff"],
  POPUP: [<Store key="i" className="h-1/2 w-1/2" strokeWidth={2} />, "#e7e5dc", "#1d2b22"],
  MANUAL: [<PenLine key="i" className="h-1/2 w-1/2" strokeWidth={2} />, "#e7e5dc", "#1d2b22"],
  EBAY: ["eBay", "#ffffff", "#e53238"],
  TIKTOK: [<Music2 key="i" className="h-1/2 w-1/2" strokeWidth={2.5} />, "#111111", "#fff"],
  AMAZON: ["a", "#232f3e", "#ff9900"],
  WIX: ["Wix", "#111111", "#fff"],
  SQUARESPACE: ["Sq", "#111111", "#fff"],
};
export default function ChannelMark({ channel, size = 48 }: { channel: string; size?: number }) {
  const [t, bg, fg] = MARKS[channel] ?? ["?", "#e7e5dc", "#1d2b22"];
  return (
    <span className="grid flex-none place-items-center rounded-xl border border-ink/10 font-display font-black" style={{ width: size, height: size, background: bg, color: fg, fontSize: typeof t === "string" && t.length > 2 ? size * 0.3 : size * 0.45 }}>
      {t}
    </span>
  );
}
