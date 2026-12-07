import { redirect } from "next/navigation";

export const instant = false;

/** Legacy path — overview lives at /admin. */
export default function LegacyAdminDashboardRedirect() {
  redirect("/admin");
}
