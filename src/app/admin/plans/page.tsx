import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { PlansManager } from "@/components/superadmin/plans-manager";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = { title: "Plans" };

export default async function AdminPlansPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Plans"
        description="Create and publish subscription plans. Active plans appear automatically on public pricing — nothing is seeded."
      />
      <PlansManager />
    </div>
  );
}
