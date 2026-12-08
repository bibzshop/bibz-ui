import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import { type BotLook, DEFAULT_BOT_LOOK, DEFAULT_MENTOR_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";

const REVIEWER: BotLook = { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" };
const WRITER: BotLook = { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo" };

export const layout = "center";

export default function AgentAvatarDemo() {
  return (
    <div className="flex items-center gap-4">
      <AgentAvatar name="Builder" look={DEFAULT_BOT_LOOK} size="xl" status="working" />
      <AgentAvatar name="Reviewer" look={REVIEWER} size="xl" status="waiting" />
      <AgentAvatar name="Mentor" look={DEFAULT_MENTOR_LOOK} size="xl" status="done" />
      <AgentAvatar name="Ada Lovelace" size="xl" status="idle" />
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-end gap-3">
      {(["sm", "default", "lg", "xl"] as const).map((size) => (
        <AgentAvatar key={size} name="Writer" look={WRITER} size={size} />
      ))}
    </div>
  ),
  "Every status": () => (
    <div className="flex items-center gap-3">
      {(["working", "waiting", "error", "done", "idle"] as const).map((status, i) => (
        <AgentAvatar key={status} name={status} look={DEFAULT_BOT_LOOK} size="lg" status={status} seed={i} />
      ))}
    </div>
  ),
  "Without a look: initials": () => (
    <div className="flex items-center gap-3">
      <AgentAvatar name="Grace Hopper" size="lg" />
      <AgentAvatar name="release-bot" size="lg" status="working" />
      <AgentAvatar name="Q" size="lg" />
    </div>
  ),
  "Always moving": () => <AgentAvatar name="Builder" look={REVIEWER} size="xl" animate="always" status="working" />,
};

export const props = [
  { name: "name", type: "string", description: "Accessible name; the initials when there is no look or picture." },
  { name: "look", type: "BotLook", description: "The mascot's look; its head is drawn, frozen." },
  { name: "src", type: "string", description: "A picture, used when there is no look." },
  { name: "size", type: '"sm" | "default" | "lg" | "xl"', default: '"default"', description: "24, 32, 40 or 56 px." },
  {
    name: "status",
    type: '"working" | "waiting" | "error" | "done" | "idle"',
    description: "A dot in the status colour; also picks the mascot's mood.",
  },
  { name: "mood", type: "BotMood", description: "Overrides the mood the status gives." },
  {
    name: "animate",
    type: '"hover" | "always" | "never"',
    default: '"hover"',
    description: "When the mascot moves; frozen otherwise.",
  },
  { name: "seed", type: "number", default: "name.length", description: "Desynchronises blinking." },
  { name: "colors", type: "Partial<BotColors>", description: "The mascot's colours (CSS colours)." },
];
