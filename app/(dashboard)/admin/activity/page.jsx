import { LogList, Pager } from "@/components/admin/Parts";
import { PageHeader } from "@/components/ui";
import { paged, readQuery, requireAdminPage } from "@/lib/admin";
import { plain } from "@/lib/api";
import { dayTime } from "@/lib/format";
import AdminLog from "@/models/AdminLog";
import "@/models/User";

export const metadata = { title: "Admin activity" };

export default async function Activity({ searchParams }) {
  await requireAdminPage();
  const { page } = await readQuery(searchParams, "none", []);
  const list = await paged(AdminLog, {}, page, (f) => f.sort({ at: -1 }).populate("user", "name businessName"));
  return (
    <>
      <PageHeader title="Admin activity" sub="Who changed what in this panel. Entries cannot be edited or removed here." />
      <LogList rows={plain(list.rows).map((r) => ({ ...r, when: dayTime(r.at) }))} showUser />
      <Pager base="/admin/activity" page={list.page} pages={list.pages} />
    </>
  );
}
