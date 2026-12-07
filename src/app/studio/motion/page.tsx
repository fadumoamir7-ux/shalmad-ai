import { StudioToolPage } from "@/components/studio/studio-tool-page";

export const instant = false;

export default function StudioMotionPage() {
  return (
    <StudioToolPage
      title="Motion Control"
      description="Copy motion from a reference video. Keep the person. Available only with a matching model."
      tool="motion_control"
      placeholder="Copy the hand gesture from the reference clip, keep the same person"
      requiresImage
      requiresMotionVideo
    />
  );
}
