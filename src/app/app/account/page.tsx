import { requireUser } from "@/lib/auth";
import { updateAccount, upgradePlan } from "@/app/actions/seller";
import { logout } from "@/app/actions/auth";
export const metadata = { title: "Account" };
export default async function Account() {
  const user = await requireUser(["SELLER", "ADMIN"]);
  return (
    <div className="max-w-2xl">
      <h1 className="page-title">Account &amp; Help</h1>
      <form action={updateAccount} className="card mt-6 space-y-4 p-6">
        <h2 className="text-lg font-black">Profile</h2>
        <div><label className="label">Name</label><input name="name" defaultValue={user.name} className="input" /></div>
        <div><label className="label">Email</label><input value={user.email} disabled className="input bg-cream" /></div>
        <button className="btn-primary">Save changes</button>
      </form>
      <div className="card mt-6 flex items-center justify-between p-6">
        <div><h2 className="text-lg font-black">Plan: {user.plan === "PREMIUM" ? "Premium" : "Free"}</h2><p className="text-sm text-ink-soft">{user.plan === "PREMIUM" ? "You save up to 20% on every product." : "Upgrade to save up to 20% on all products."}</p></div>
        <form action={upgradePlan}><button className={user.plan === "PREMIUM" ? "btn-outline" : "btn-mint"}>{user.plan === "PREMIUM" ? "Downgrade" : "Upgrade for $29/mo"}</button></form>
      </div>
      <div className="card mt-6 p-6 text-sm"><h2 className="text-lg font-black">Help</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft"><li>Create products from the Catalog, design them in the editor, then publish.</li><li>Orders are charged to your wallet when they go to production.</li><li>Connect Etsy from the Stores page once your API keys are set.</li></ul></div>
      <form action={logout} className="mt-6"><button className="btn-outline">Log out</button></form>
    </div>
  );
}
