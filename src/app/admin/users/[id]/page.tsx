import { UserManagePanel } from "@/components/superadmin/user-manage-panel";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <UserManagePanel userId={id} />;
}
