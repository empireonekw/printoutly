import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideCards, H1, Printed, SitePage, WRAP } from "@/components/site/Parts";
import { GUIDES } from "@/lib/guides";
import { getSiteData } from "@/lib/siteData";

const find = async (params) => {
  const { slug } = await params;
  return GUIDES.find((g) => g.slug === slug);
};

export async function generateMetadata({ params }) {
  const guide = await find(params);
  return guide ? { title: guide.title, description: guide.summary } : {};
}

export default async function Guide({ params }) {
  const guide = await find(params);
  if (!guide) notFound();
  const site = await getSiteData();
  const at = GUIDES.indexOf(guide);
  const next = [1, 2, 3].map((n) => GUIDES[(at + n) % GUIDES.length]);
  return (
    <SitePage site={site}>
      <article>
        <header style={{ background: guide.cover.bg }}>
          <div className={`${WRAP} grid items-center gap-6 pt-10 md:grid-cols-[1.4fr_1fr] md:py-10`}>
            <div>
              <Link href="/resources" className="link">Resource center</Link>
              <h1 className={`${H1} mt-5`}>{guide.title}</h1>
              <p className="mt-5 max-w-[48ch] text-lg">{guide.summary}</p>
              <p className="mt-3 font-semibold">{guide.topic}, {guide.minutes} min read</p>
            </div>
            <Printed type={guide.cover.type} color={guide.cover.color} design={guide.cover.design} className="mx-auto w-full max-w-xs md:max-w-sm" />
          </div>
        </header>
        <div className="mx-auto max-w-[44rem] space-y-10 px-5 py-16 text-lg leading-relaxed sm:px-8">
          {guide.sections(site.items).map((s) => (
            <section key={s.h}>
              <h2 className="text-[1.75rem]">{s.h}</h2>
              {s.p?.map((p) => <p key={p} className="mt-3">{p}</p>)}
              {s.steps && <ol className="mt-4 list-decimal space-y-2.5 pl-6 marker:font-bold">{s.steps.map((t) => <li key={t} className="pl-2">{t}</li>)}</ol>}
            </section>
          ))}
          <Link href={site.startHref} className="btn btn-primary btn-lg">Start designing</Link>
        </div>
      </article>
      <section className="border-t border-line">
        <div className={`${WRAP} py-16`}>
          <h2 className="mb-6 text-[1.75rem]">Read next</h2>
          <GuideCards guides={next} />
        </div>
      </section>
    </SitePage>
  );
}
