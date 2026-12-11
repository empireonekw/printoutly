"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, icon, children, dark = false, exact = false }: { href: string; icon: React.ReactNode; children: React.ReactNode; dark?: boolean; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  const cls = dark
    ? active ? "bg-white/10 text-white font-semibold" : "text-white/70 hover:bg-white/5 hover:text-white"
    : active ? "bg-cream-dark/80 font-semibold" : "hover:bg-cream-dark/50";
  return (
    <Link href={href} className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${cls}`}>
      <span className="grid w-4 place-items-center opacity-80 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>{children}
    </Link>
  );
}
