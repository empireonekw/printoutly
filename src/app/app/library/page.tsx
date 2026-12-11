import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import UploadButton from "@/components/UploadButton";
export const metadata = { title: "My library" };
export default async function Library() {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const uploads = await db.upload.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <div className="flex items-center"><h1 className="page-title mr-auto">My library</h1><UploadButton /></div>
      <p className="mt-1 text-ink-soft">Designs you upload here are available in the product editor.</p>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {uploads.map((u) => <div key={u.id} className="card overflow-hidden"><div className="aspect-square bg-cream p-3"><img alt={u.name} src={u.url} className="h-full w-full object-contain" /></div><p className="truncate p-2 text-xs">{u.name}</p></div>)}
        {!uploads.length && <p className="col-span-full py-16 text-center text-ink-muted">No uploads yet.</p>}
      </div>
    </div>
  );
}
