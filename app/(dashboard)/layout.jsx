import Shell from "@/components/dashboard/Shell";
import { ToastProvider } from "@/components/ui";
import { publicUser, requirePageUser } from "@/lib/auth";
import { payments } from "@/lib/payments";

export default async function DashboardLayout({ children }) {
  const user = await requirePageUser();
  const balance = await payments.getBalance(String(user._id));
  return (
    <ToastProvider>
      <Shell user={publicUser(user)} available={balance.available}>{children}</Shell>
    </ToastProvider>
  );
}
