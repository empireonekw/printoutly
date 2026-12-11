import Link from "next/link";
export default function Logo({ href = "/", light = false, className = "" }: { href?: string; light?: boolean; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" className={light ? "fill-mint" : "fill-forest dark:fill-mint"} />
        <path d="M10 8h7.5a6 6 0 0 1 0 12H14v4h-4z M14 12v4h3.3a2 2 0 0 0 0-4z" className={light ? "fill-forest" : "fill-mint dark:fill-forest"} fillRule="evenodd" />
      </svg>
      <span className={`font-display text-[22px] font-black tracking-tight ${light ? "text-white" : "text-ink"}`}>printoutly</span>
    </Link>
  );
}
