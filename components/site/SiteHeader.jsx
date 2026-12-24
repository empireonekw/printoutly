import Link from "next/link";
import HeaderNav from "@/components/site/HeaderNav";
import { Logo } from "@/components/ui";

export default function SiteHeader({ signedIn }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="Printoutly home"><Logo /></Link>
        <HeaderNav signedIn={signedIn} />
      </div>
    </header>
  );
}
