import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { PaymentsTable } from "@/components/superadmin/payments-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = { title: "Payments" };

export default async function AdminPaymentsPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Payments"
        description="Track subscription and credit payments across users — status, plans, references, and revenue."
      />
      <PaymentsTable />
    </div>
  );
}
