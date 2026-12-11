import AuthShell from "@/components/AuthShell";
import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Log in", description: "Log in to your Printoutly account to manage products, orders and stores.", alternates: { canonical: "/login" }, robots: { index: false, follow: true } };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return (
    <AuthShell title={<>Welcome<br />back</>}>
      <AuthForm mode="login" next={next} />
      <div className="mx-auto mt-8 max-w-sm rounded-md border border-dashed border-ink/20 p-3 text-xs text-ink-muted">
        <b>Demo accounts:</b> admin@printoutly.com / admin123 · seller@printoutly.com / seller123 · customer@printoutly.com / customer123
      </div>
    </AuthShell>
  );
}
