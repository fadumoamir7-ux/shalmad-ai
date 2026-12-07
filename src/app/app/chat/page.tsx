import { ToolPanel } from "@/components/app/tool-panel";

export default function Page() {
  return (
    <ToolPanel
      title="AI Chat"
      description="General studio chat through an enabled OpenRouter chat model. Director remains the structured planning tool."
      tool="chat"
    />
  );
}
