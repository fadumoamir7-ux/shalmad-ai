import { FeaturePage } from "@/components/site/feature-page";
import { FEATURE_PAGES } from "@/lib/marketing-content";

const page = FEATURE_PAGES.find((p) => p.slug === "ai-image")!;

export const metadata = { title: "AI Image Generator" };

export default function Page() {
  return <FeaturePage {...page} />;
}
