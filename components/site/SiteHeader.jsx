import Link from "next/link";
import { Logo } from "@/components/ui";

export default function SiteHeader({ signedIn }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="Printoutly home"><Logo /></Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Link href="/browse" className="btn btn-quiet hidden md:inline-flex">Catalog</Link>
          <Link href="/#how" className="btn btn-quiet hidden md:inline-flex">How it works</Link>
          <Link href="/#pricing" className="btn btn-quiet hidden md:inline-flex">Pricing</Link>
          {signedIn ? (
            <Link href="/overview" className="btn btn-primary">Go to dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-quiet">Log in</Link>
              <Link href="/register" className="btn btn-primary">Open a shop</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
