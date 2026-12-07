import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { UsersTable } from "@/components/superadmin/users-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;

export const metadata = { title: "Users" };

export default async function AdminUsersPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Users"
        description="Search, filter and manage accounts. New users register publicly — there is no create-user action here."
      />
      <UsersTable />
    </div>
  );
}
