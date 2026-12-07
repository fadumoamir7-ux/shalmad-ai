import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { ContentWorkspace } from "@/components/superadmin/content-workspace";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = {
  title: "Content",
  description: "Dark and light logos and favicons for SHALMAD AI.",
};

export default async function AdminContentPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Content"
        description="Logo tab — dark/light logos and favicons."
      />
      <ContentWorkspace />
    </div>
  );
}
