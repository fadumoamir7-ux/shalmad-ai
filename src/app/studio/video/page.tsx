import { redirect } from "next/navigation";

export const instant = false;

export const metadata = {
  title: "Create video",
};

/** Unified home workspace — video brief via + menu; Motion Control for generate. */
export default function StudioVideoPage() {
  redirect("/studio");
}
