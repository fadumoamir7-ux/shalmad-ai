import { ToolPanel } from "@/components/app/tool-panel";

export default function Page() {
  return (
    <ToolPanel
      title="Motion Control"
      description="Character photo + reference video. Stays unavailable unless a motion-capable model is verified and enabled."
      tool="motion_control"
      requiresImage
      requiresMotionVideo
    />
  );
}
