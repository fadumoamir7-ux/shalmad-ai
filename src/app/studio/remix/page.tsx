import { StudioToolPage } from "@/components/studio/studio-tool-page";

export const instant = false;

export default function StudioRemixPage() {
  return (
    <StudioToolPage
      title="Remix"
      description="Start from an existing generation or photo and restyle the scene — same product, new take."
      tool="image_to_video"
      placeholder="Same cream jar, outdoor café table, natural daylight, handheld framing"
      requiresImage
    />
  );
}
