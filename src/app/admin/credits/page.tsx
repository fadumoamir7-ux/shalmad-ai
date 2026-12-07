import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { CreditsTable } from "@/components/superadmin/credits-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = { title: "Credits" };

export default async function AdminCreditsPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Credits"
        description="Track user balances, filter by plan, and adjust credits with a required reason."
      />
      <CreditsTable />
    </div>
  );
}
