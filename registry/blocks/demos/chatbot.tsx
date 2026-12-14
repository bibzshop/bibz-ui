import { Chatbot } from "@/registry/blocks/ui/chatbot";

export const layout = "fullscreen";

export default function ChatbotDemo() {
  return (
    <div className="h-svh max-h-[60rem] min-h-[42rem] w-full p-2 sm:p-4">
      <Chatbot className="h-full" />
    </div>
  );
}

export const variants = {
  "Empty welcome with Grainient": () => (
    <div className="h-[42rem] w-full p-2 sm:p-4">
      <Chatbot
        className="h-full"
        defaultEffect="grainient"
        defaultSidebarOpen={false}
        initialSessions={[
          {
            id: "sess-empty",
            title: "New conversation",
            updatedAt: "Just now",
            group: "Today",
            modelId: "claude-sonnet-4-6",
            tokensUsed: 2_400,
            turns: [],
          },
        ]}
      />
    </div>
  ),
  "Compact without sidebar": () => (
    <div className="h-[42rem] w-full p-2 sm:p-4">
      <Chatbot className="h-full" defaultSidebarOpen={false} defaultEffect="dither" />
    </div>
  ),
};

export const props = [
  {
    name: "initialSessions",
    type: "ChatbotSession[]",
    description: "Preloaded conversation threads with turns, reasoning, tools, plans, approvals, sources and code.",
  },
  {
    name: "models",
    type: "ModelOption[]",
    description: "Selectable models rendered in the top bar ModelSelector.",
  },
  {
    name: "efforts",
    type: "EffortOption[]",
    description: "Optional reasoning-effort levels shown inside the ModelSelector.",
  },
  {
    name: "defaultModelId",
    type: "string",
    default: '"claude-sonnet-4-6"',
    description: "Model assigned to newly created conversations.",
  },
  {
    name: "defaultEffect",
    type: '"none" | "dither" | "grainient"',
    default: '"none"',
    description: "Subtle EffectSurface layer applied to the header and empty welcome frame.",
  },
  {
    name: "defaultSidebarOpen",
    type: "boolean",
    default: "true",
    description: "Controls whether the conversation history sidebar starts expanded.",
  },
  {
    name: "onSendMessage",
    type: "(sessionId: string, text: string) => void",
    description: "Called whenever the user submits a prompt.",
  },
  {
    name: "onApprovalResolve",
    type: "(sessionId: string, turnId: string, resolution: ApprovalResolution) => void",
    description: "Called when a user approves or denies a guarded tool call.",
  },
];
