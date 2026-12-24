import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-4xl">This page is not here</h1>
      <p className="text-soft">The link may be old, or the item was removed.</p>
      <Link href="/" className="btn btn-primary mx-auto">Go to the homepage</Link>
    </main>
  );
}
