import { redirect } from "next/navigation";

export const instant = false;

export const metadata = {
  title: "Create image",
};

/** Image generation lives on Home — ChatGPT-style workspace. */
export default function StudioImagePage() {
  redirect("/studio");
}
