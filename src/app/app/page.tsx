import { redirect } from "next/navigation";

export const instant = false;

/** Legacy path — Hufan customer home is /studio. */
export default function AppRedirectPage() {
  redirect("/studio");
}
