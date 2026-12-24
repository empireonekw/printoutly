import Link from "next/link";
import { redirect } from "next/navigation";
import Mockup from "@/components/Mockup";
import { Logo } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { templateLayers } from "@/lib/design";

export default async function AuthLayout({ children }) {
  if (await getCurrentUser()) redirect("/overview");
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col p-6 sm:p-10">
        <Link href="/" aria-label="Printoutly home"><Logo /></Link>
        <div className="m-auto w-full max-w-sm py-10">{children}</div>
      </main>
      <div className="hidden place-items-center bg-[#f7b5bf] lg:grid">
        <Mockup type="hoodie" color="#24523f" layers={templateLayers("star")} animateKey="a" className="w-4/5 max-w-xl" />
      </div>
    </div>
  );
}
