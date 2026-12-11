import AuthShell from "@/components/AuthShell";
import { pageMeta } from "@/lib/seo";
import AuthForm from "@/components/AuthForm";
export const metadata = pageMeta({ title: "Start selling for free", description: "Create a free Printoutly account. Design custom products and sell them on Etsy, Shopify or your own store with no upfront costs.", path: "/signup" });
export default async function Signup({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const { next = "", as } = await searchParams;
  const customer = as === "customer";
  return (
    <AuthShell title={customer ? <>Create your<br />account</> : <>Start earning<br />for free</>}>
      <AuthForm mode="signup" next={next} role={customer ? "CUSTOMER" : "SELLER"} />
    </AuthShell>
  );
}
