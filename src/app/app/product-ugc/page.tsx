import { ToolPanel } from "@/components/app/tool-panel";

export default function Page() {
  return (
    <ToolPanel
      title="Product UGC"
      description="Describe product action and environment. Keep labels readable. Requires an enabled video model."
      tool="product_ugc"
      requiresImage
    />
  );
}
