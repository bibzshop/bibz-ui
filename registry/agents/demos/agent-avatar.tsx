import * as React from "react";

import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import { type BotLook, DEFAULT_BOT_LOOK, DEFAULT_MENTOR_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import type { Status } from "@/registry/base/ui/status-indicator";

const REVIEWER: BotLook = { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" };
const WRITER: BotLook = { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo" };
const OPS: BotLook = { ...DEFAULT_BOT_LOOK, head: "capsule", eyes: "pixel", antenna: "bolt", color: "jade" };
const SCOUT: BotLook = { ...DEFAULT_BOT_LOOK, head: "dome", eyes: "anime", hat: "beanie", color: "gold" };

const STATUSES: { status: Status; name: string; look: BotLook; caption: string }[] = [
  { status: "working", name: "Builder", look: DEFAULT_BOT_LOOK, caption: "Working" },
  { status: "waiting", name: "Reviewer", look: REVIEWER, caption: "Waiting" },
  { status: "error", name: "Ops", look: OPS, caption: "Error" },
  { status: "done", name: "Mentor", look: DEFAULT_MENTOR_LOOK, caption: "Done" },
  { status: "idle", name: "Writer", look: WRITER, caption: "Idle" },
];

export const layout = "center";

export default function AgentAvatarDemo() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-6">
      {STATUSES.map(({ status, name, look, caption }, i) => (
        <figure key={status} className="m-0 flex flex-col items-center gap-3">
          <AgentAvatar name={name} look={look} size="xl" status={status} seed={i} />
          <figcaption className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-medium">{name}</span>
            <span className="text-xs text-muted-foreground">{caption}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Cycles through the statuses so each transition plays: the error shake, the done burst. */
const ORDER: Status[] = ["idle", "working", "waiting", "working", "error", "working", "done"];

function Cycling() {
  const [at, setAt] = React.useState(0);
  React.useEffect(() => {
    const id = window.setInterval(() => setAt((n) => (n + 1) % ORDER.length), 1800);
    return () => window.clearInterval(id);
  }, []);
  const status = ORDER[at] ?? "idle";
  return (
    <div className="flex flex-col items-center gap-4">
      <AgentAvatar name="Scout" look={SCOUT} size="2xl" status={status} />
      <span className="font-mono text-xs text-muted-foreground">{status}</span>
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-end gap-5">
      {(["sm", "default", "lg", "xl", "2xl"] as const).map((size) => (
        <AgentAvatar key={size} name="Writer" look={WRITER} size={size} status="working" />
      ))}
    </div>
  ),
  "State changes": Cycling,
  "Paint styles": () => (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {(["dots", "dither", "pixel", "morph", "lowpoly", "crt"] as const).map((render) => (
        <AgentAvatar key={render} name={render} look={REVIEWER} size="xl" render={render} animate="never" />
      ))}
    </div>
  ),
  "Dot instead of a ring": () => (
    <div className="flex items-center gap-3">
      {STATUSES.map(({ status, name, look }, i) => (
        <AgentAvatar key={status} name={name} look={look} size="lg" status={status} indicator="dot" seed={i} />
      ))}
    </div>
  ),
  "Without a look: initials": () => (
    <div className="flex items-center gap-4">
      <AgentAvatar name="Grace Hopper" size="xl" />
      <AgentAvatar name="release-bot" size="xl" status="working" color="var(--cat-3)" />
      <AgentAvatar name="Q" size="xl" color="var(--cat-7)" status="done" />
    </div>
  ),
  "Always moving": () => <AgentAvatar name="Reviewer" look={REVIEWER} size="2xl" animate="always" status="working" />,
};

export const props = [
  { name: "name", type: "string", description: "Accessible name; the initials when there is no look or picture." },
  { name: "look", type: "BotLook", description: "The mascot's look; its head is drawn on a disc in its colour." },
  { name: "src", type: "string", description: "A picture, used when there is no look." },
  {
    name: "size",
    type: '"sm" | "default" | "lg" | "xl" | "2xl"',
    default: '"default"',
    description: "24, 32, 40, 56 or 96 px.",
  },
  {
    name: "status",
    type: '"working" | "waiting" | "error" | "done" | "idle"',
    description: "The state ring (or dot); also picks the mascot's mood.",
  },
  {
    name: "indicator",
    type: '"ring" | "dot" | "none"',
    default: '"ring"',
    description: "Working: a turning arc; waiting: a pulse; error: one shake; done: a burst.",
  },
  {
    name: "render",
    type: '"dots" | "dither" | "pixel" | "morph" | "lowpoly" | "crt"',
    description: "How the mascot is painted.",
  },
  { name: "mood", type: "BotMood", description: "Overrides the mood the status gives." },
  {
    name: "animate",
    type: '"hover" | "always" | "never"',
    default: '"hover"',
    description: "When the mascot moves; frozen otherwise.",
  },
  { name: "awake", type: "boolean", description: "Wakes it as a hover would (a parent card's hover)." },
  { name: "color", type: "string", description: "The tint, a CSS colour; the look's colour by default." },
  { name: "seed", type: "number", default: "name.length", description: "Desynchronises blinking." },
  { name: "colors", type: "Partial<BotColors>", description: "The mascot's colours (CSS colours)." },
];
