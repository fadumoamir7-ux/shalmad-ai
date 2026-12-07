import { ToolPanel } from "@/components/app/tool-panel";

export default function Page() {
  return (
    <ToolPanel
      title="Text to Video"
      description="Write a creator-style brief. Generation runs only when an enabled OpenRouter video model supports text input."
      tool="text_to_video"
    />
  );
}
