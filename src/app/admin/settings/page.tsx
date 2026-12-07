import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { SettingsWorkspace } from "@/components/superadmin/settings-workspace";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;
export const metadata = {
  title: "Settings",
  description: "Admin profile settings for SHALMAD AI.",
};

export default async function AdminSettingsPage() {
  await requireAdmin();
  return (
    <div className="grid gap-4">
      <AdminPageHeader
        title="Settings"
        description="Manage your admin profile, avatar, and account details."
      />
      <SettingsWorkspace />
    </div>
  );
}
