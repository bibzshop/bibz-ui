import { Chatbot } from "@/registry/blocks/ui/chatbot";

export const layout = "fullscreen";

export default function ChatbotDemo() {
  return (
    <div className="h-svh">
      <Chatbot className="rounded-none border-0" />
    </div>
  );
}

const frame = "h-[40rem] w-full";
const empty = [
  {
    id: "sess-empty",
    title: "New chat",
    updatedAt: "Just now",
    group: "Today",
    modelId: "claude-sonnet-5-6",
    tokensUsed: 0,
    turns: [],
  },
] as const;

export const variants = {
  "New chat": () => (
    <div className={frame}>
      <Chatbot defaultEffect="dither" defaultSidebarOpen={false} initialSessions={empty} />
    </div>
  ),
  "The answer fails": () => (
    <div className={frame}>
      <Chatbot
        defaultSidebarOpen={false}
        initialSessions={empty}
        respond={() => Promise.reject(new Error("The model is overloaded."))}
      />
    </div>
  ),
};

export const props = [
  {
    name: "initialSessions",
    type: "ChatbotSession[]",
    description: "The chats at the start: turns with reasoning, tools, a plan, an approval, sources and code.",
  },
  {
    name: "models",
    type: "ModelOption[]",
    description: "The models offered in the composer.",
  },
  {
    name: "efforts",
    type: "EffortOption[]",
    description: "How long the model may think.",
  },
  {
    name: "defaultModelId",
    type: "string",
    default: '"claude-sonnet-5-6"',
    description: "Model assigned to newly created conversations.",
  },
  {
    name: "defaultEffect",
    type: '"none" | "dither" | "grainient"',
    default: '"none"',
    description: "An effect behind the welcome screen.",
  },
  {
    name: "defaultSidebarOpen",
    type: "boolean",
    default: "true",
    description: "Controls whether the conversation history sidebar starts expanded.",
  },
  {
    name: "respond",
    type: "(prompt, { session, signal }) => AsyncIterable<string> | Promise<string>",
    description:
      "Answers a prompt, in pieces or whole. A rejection shows with “Try again”. Without it, a canned reply.",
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
