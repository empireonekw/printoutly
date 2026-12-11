import { PRIVATE } from "@/lib/seo";
import CartCheckout from "@/components/CartCheckout";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Cart", ...PRIVATE };

export default async function Cart({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getUser();
  return <main className="mx-auto max-w-6xl px-6 py-10"><h1 className="mb-6 font-display text-4xl font-black">Your cart</h1><CartCheckout slug={slug} prefill={user ? { name: user.name, email: user.email } : undefined} /></main>;
}
