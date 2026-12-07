import { FeaturePage } from "@/components/site/feature-page";
import { FEATURE_PAGES } from "@/lib/marketing-content";

const page = FEATURE_PAGES.find((p) => p.slug === "image-to-video")!;

export const metadata = { title: "Image to Video" };

export default function Page() {
  return <FeaturePage {...page} />;
}
