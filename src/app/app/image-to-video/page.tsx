import { ToolPanel } from "@/components/app/tool-panel";

export default function Page() {
  return (
    <ToolPanel
      title="Image to Video"
      description="Animate a still with models that accept a first frame. Identity-preserving uploads attach from Assets."
      tool="image_to_video"
      requiresImage
    />
  );
}
