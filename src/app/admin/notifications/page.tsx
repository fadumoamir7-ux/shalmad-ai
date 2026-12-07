import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { NotificationsTable } from "@/components/superadmin/notifications-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = {
  title: "Notifications",
  description: "Platform activity feed for payments, credits, signups, and contacts.",
};

export default async function AdminNotificationsPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Notifications"
        description="Live platform activity — new payments, credit updates, registrations, and more."
      />
      <NotificationsTable />
    </div>
  );
}
