import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { ActivityLogsTable } from "@/components/superadmin/activity-logs-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = {
  title: "Activity logs",
  description: "Immutable audit trail of admin console actions.",
};

export default async function AdminActivityPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Activity logs"
        description="Readable audit trail of admin actions across users, credits, payments, and settings."
      />
      <ActivityLogsTable />
    </div>
  );
}
