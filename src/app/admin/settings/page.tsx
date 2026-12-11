import { db } from "@/lib/db";
import { saveSettings } from "@/app/actions/admin";
export const metadata = { title: "Settings" };
export default async function AdminSettings() {
  const rows = await db.platformSetting.findMany();
  const v = (k: string) => rows.find((r) => r.key === k)?.value ?? "";
  return (
    <form action={saveSettings} className="card max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-black">Platform settings</h1>
      <div><label className="label">Announcement bar text</label><input name="announcement" defaultValue={v("announcement")} className="input" /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className="label">Platform fee %</label><input name="platformFeePercent" defaultValue={v("platformFeePercent")} className="input" /></div>
        <div><label className="label">Premium price (cents)</label><input name="premiumMonthly" defaultValue={v("premiumMonthly")} className="input" /></div>
        <div><label className="label">Premium discount %</label><input name="premiumDiscountPercent" defaultValue={v("premiumDiscountPercent")} className="input" /></div>
      </div>
      <button className="btn-primary">Save settings</button>
    </form>
  );
}
