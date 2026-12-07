import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { SubscriptionsTable } from "@/components/superadmin/subscriptions-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = { title: "Subscriptions" };

export default async function AdminSubscriptionsPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Subscriptions"
        description="Search and manage live subscriptions. Upgrade plans and adjust credits from each record."
      />
      <SubscriptionsTable />
    </div>
  );
}
