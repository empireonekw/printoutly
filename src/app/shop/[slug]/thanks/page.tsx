import { PRIVATE } from "@/lib/seo";
import { Check } from "lucide-react";
import Link from "next/link";
import { getUser } from "@/lib/auth";
export const metadata = { title: "Order placed", ...PRIVATE };

export default async function Thanks({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ order?: string }> }) {
  const { slug } = await params; const { order } = await searchParams;
  const user = await getUser();
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-mint"><Check className="h-8 w-8" strokeWidth={3} /></div>
      <h1 className="mt-6 font-display text-4xl font-black">Thank you!</h1>
      <p className="mt-3 text-ink-soft">Your order <b>{order}</b> has been placed. We&apos;ll email you when it ships.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href={`/shop/${slug}`} className="btn-outline">Keep shopping</Link>
        {user?.role === "CUSTOMER" ? <Link href="/account" className="btn-primary">Track my orders</Link> : <Link href={`/signup?as=customer&next=/account`} className="btn-primary">Create an account</Link>}
      </div>
    </main>
  );
}
