import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { ContactsTable } from "@/components/superadmin/contacts-table";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = {
  title: "Contacts",
  description: "Contact form submissions from the public website.",
};

export default async function AdminContactsPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Contacts"
        description="Messages submitted from the public contact page."
      />
      <ContactsTable />
    </div>
  );
}
