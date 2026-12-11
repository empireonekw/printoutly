import ThemeToggle from "@/components/ThemeToggle";
import { Sparkles, X } from "lucide-react";
import Link from "next/link";
import Logo from "./Logo";
import { img } from "@/lib/utils";

export default function AuthShell({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[42%_58%]">
      <aside className="relative hidden overflow-hidden bg-[#1f5fb8] p-12 text-white lg:block">
        <div className="absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "6px 6px" }} />
        <h2 className="relative font-display text-4xl font-black uppercase leading-none">Start your <span className="text-sky">holiday store</span></h2>
        <p className="relative mt-4 max-w-sm text-lg text-white/90">Holiday shopping is in full swing and it&apos;s not too late to cash in. Put your designs on gift-ready products and turn them into holiday profits.</p>
        <div className="relative mt-10 h-[420px]">
          <div className="absolute left-0 top-28 w-64 rotate-[-4deg] border-[10px] border-white bg-surface shadow-2xl"><img alt="" src={img("1578587018452-892bacefd3f2", 500)} className="h-72 w-full object-cover" /></div>
          <div className="absolute left-52 top-0 w-56 rotate-[5deg] border-[10px] border-white bg-surface shadow-2xl"><img alt="" src={img("1514228742587-6b1558fcca3d", 500)} className="h-56 w-full object-cover" /></div>
          <span className="absolute left-40 top-6 grid h-14 w-14 place-items-center rounded-full bg-mint font-display text-2xl text-ink">$</span>
          <Sparkles className="absolute left-[340px] top-72 h-12 w-12" />
        </div>
      </aside>
      <main className="relative flex flex-col bg-cream px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between"><Logo /><span className="flex items-center gap-2"><ThemeToggle /><Link href="/" aria-label="Close" className="text-ink-soft"><X className="h-6 w-6" /></Link></span></div>
        <div className="flex flex-1 flex-col justify-center py-10">
          <h1 className="mb-10 text-center font-display text-5xl font-black uppercase leading-[0.9] sm:text-7xl">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
