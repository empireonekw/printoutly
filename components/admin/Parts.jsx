import Form from "next/form";
import Link from "next/link";
import { Icon } from "@/components/ui";

const href = (base, params) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 1).map(([k, v]) => [k, String(v)])).toString();
  return query ? `${base}?${query}` : base;
};

export function Search({ action, q, keep = {}, label }) {
  return (
    <Form action={action} className="mb-4 flex max-w-xl gap-2" role="search">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <input key={q} name="q" type="search" defaultValue={q} maxLength={100} className="field" aria-label={label} placeholder={label} />
      <button className="btn btn-plain"><Icon name="search" size={18} />Search</button>
      {q && <Link href={href(action, keep)} className="btn btn-quiet">Clear</Link>}
    </Form>
  );
}

/** options: [value, label, count?] */
export function Filters({ base, name, value, params = {}, options }) {
  return (
    <nav className="mb-4 flex flex-wrap gap-1.5" aria-label="Filter">
      {options.filter(([v, , n]) => n === undefined || n > 0 || !v || v === value).map(([v, label, n]) => (
        <Link key={v} href={href(base, { ...params, [name]: v })} aria-current={v === value ? "true" : undefined} className={`inline-flex min-h-9 items-center gap-1.5 rounded-ctl px-3.5 font-semibold ${v === value ? "bg-ink text-white" : "bg-mist hover:bg-line"}`}>
          {label}{n !== undefined && <span className="num font-normal">{n}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Pager({ base, page, pages, params = {} }) {
  if (pages < 2) return null;
  const step = (to, label) => (to < 1 || to > pages ? <span className="btn btn-plain opacity-50">{label}</span> : <Link href={href(base, { ...params, page: to })} className="btn btn-plain">{label}</Link>);
  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pages">
      {step(page - 1, "Newer")}<span className="num text-soft">Page {page} of {pages}</span>{step(page + 1, "Older")}
    </nav>
  );
}

/** head: [label, right?] */
export function Table({ head, min = "min-w-[720px]", empty, children }) {
  if (empty) return <p className="rounded-tile bg-mist p-8 text-center text-soft">{empty}</p>;
  return (
    <div className="panel overflow-x-auto">
      <table className={`num w-full text-left ${min} [&_td]:px-4 [&_td]:py-3`}>
        <thead className="border-b border-line text-sm text-soft"><tr>{head.map(([label, right]) => <th key={label} className={`px-4 py-3 font-semibold ${right ? "text-right" : ""}`}>{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export const UserLink = ({ user }) =>
  user ? <Link href={`/admin/users/${user._id}`} className="link">{user.businessName || user.name}</Link> : <span className="text-soft">Unknown</span>;

export const Stats = ({ items, className = "sm:grid-cols-2 xl:grid-cols-4" }) => (
  <dl className={`num grid gap-px overflow-hidden rounded-tile border border-line bg-line ${className}`}>
    {items.map(([k, v, note]) => (
      <div key={k} className="bg-white p-5"><dt className="text-soft">{k}</dt><dd className="mt-1 text-3xl font-bold tracking-tight">{v}</dd>{note && <dd className="mt-1 text-sm text-soft">{note}</dd>}</div>
    ))}
  </dl>
);

export function LogList({ rows, showUser }) {
  if (!rows.length) return <p className="rounded-tile bg-mist p-8 text-center text-soft">Nothing yet. Changes made by admins are listed here.</p>;
  return (
    <ul className="panel divide-y divide-line px-5">
      {rows.map((r) => (
        <li key={r._id} className="py-3">
          <p className="break-words">{r.text}{showUser && r.user && <> for <UserLink user={r.user} /></>}</p>
          <p className="text-sm text-soft">{r.adminName}, {r.when}</p>
        </li>
      ))}
    </ul>
  );
}
