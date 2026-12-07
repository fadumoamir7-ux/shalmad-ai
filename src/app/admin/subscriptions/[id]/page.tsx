import { SubscriptionManagePanel } from "@/components/superadmin/subscription-manage-panel";
import { requireAdmin } from "@/server/auth/session";

export const instant = false;

export default async function AdminSubscriptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <SubscriptionManagePanel subscriptionId={id} />;
}
