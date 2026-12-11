import type { Metadata } from "next";

export const SITE_NAME = "Printoutly";
export const SITE_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const abs = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);

/** Metadata for a public, indexable page. */
export function pageMeta({ title, description, path, image }: { title: string; description: string; path: string; image?: string }): Metadata {
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

/** Pages Google should never index (dashboards, carts, checkout). */
export const PRIVATE: Metadata = { robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } } };

/** Renders schema.org structured data. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
