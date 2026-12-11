import { requireUser } from "@/lib/auth";
import { updateAccount } from "@/app/actions/seller";
export default async function Profile() {
  const user = await requireUser();
  return (
    <form action={updateAccount} className="card max-w-lg space-y-4 p-6">
      <h1 className="text-2xl font-black">Profile</h1>
      <div><label className="label">Name</label><input name="name" defaultValue={user.name} className="input" /></div>
      <div><label className="label">Email</label><input value={user.email} disabled className="input bg-cream" /></div>
      <button className="btn-primary">Save</button>
    </form>
  );
}
