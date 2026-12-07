import { FeaturePage } from "@/components/site/feature-page";
import { FEATURE_PAGES } from "@/lib/marketing-content";

const page = FEATURE_PAGES.find((p) => p.slug === "text-to-video")!;

export const metadata = { title: "Text to Video" };

export default function Page() {
  return <FeaturePage {...page} />;
}
