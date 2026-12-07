import { FeaturePage } from "@/components/site/feature-page";
import { FEATURE_PAGES } from "@/lib/marketing-content";

const page = FEATURE_PAGES.find((p) => p.slug === "motion-control")!;

export const metadata = { title: "Motion Control" };

export default function Page() {
  return <FeaturePage {...page} />;
}
