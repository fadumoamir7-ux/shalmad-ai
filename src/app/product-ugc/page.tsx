import { FeaturePage } from "@/components/site/feature-page";
import { FEATURE_PAGES } from "@/lib/marketing-content";

const page = FEATURE_PAGES.find((p) => p.slug === "product-ugc")!;

export const metadata = { title: "Product UGC" };

export default function Page() {
  return <FeaturePage {...page} />;
}
