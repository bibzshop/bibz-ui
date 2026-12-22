import * as React from "react";

import { agentColorOf } from "@/registry/agents/ui/agent-avatar";
import {
  type AgentActivity,
  AgentCard,
  AgentCardActions,
  AgentCardActivity,
  AgentCardAvatar,
  AgentCardDescription,
  AgentCardFooter,
  AgentCardGroup,
  AgentCardHeader,
  AgentCardHeading,
  AgentCardMeta,
  AgentCardRole,
  AgentCardStat,
  AgentCardStats,
  AgentCardSummary,
  AgentCardTitle,
  AgentCardTools,
  AgentCardTrigger,
  type AgentSummary,
} from "@/registry/agents/ui/agent-card";
import { type BotLook, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Ellipsis, Play } from "@/registry/core/lib/icons";

const LOOKS = {
  builder: DEFAULT_BOT_LOOK,
  reviewer: { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" },
  writer: { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo" },
  ops: { ...DEFAULT_BOT_LOOK, head: "capsule", eyes: "pixel", antenna: "bolt", neck: "scarf", color: "jade" },
  scout: { ...DEFAULT_BOT_LOOK, head: "dome", eyes: "anime", hat: "beanie", color: "gold" },
  triage: {
    ...DEFAULT_BOT_LOOK,
    head: "classic",
    eyes: "cyclops",
    antenna: "ring",
    face: "monocle",
    color: "amethyst",
  },
} satisfies Record<string, BotLook>;

const AGENTS: AgentSummary[] = [
  {
    id: "builder",
    name: "Builder",
    role: "Implementation",
    description: "Implements a ticket end to end, tests first, and opens the pull request when CI is green.",
    look: LOOKS.builder,
    provider: "claude",
    model: "opus-5.5",
    effort: "high",
    status: "working",
    tools: ["Read", "Edit", "Write", "Bash", "Grep", "Glob", "TodoWrite"],
    connectors: ["github"],
    skills: ["tdd"],
  },
  {
    id: "reviewer",
    name: "Reviewer",
    role: "Code review",
    description: "Reads every diff before it merges, points at bugs and risks, never rewrites the code itself.",
    look: LOOKS.reviewer,
    provider: "codex",
    model: "gpt-5-codex",
    effort: "medium",
    status: "waiting",
    tools: ["Read", "Grep", "Glob"],
    connectors: ["github"],
    skills: ["code-review", "security"],
  },
  {
    id: "ops",
    name: "Ops",
    role: "Deploys and incidents",
    description: "Watches the deploy pipeline and rolls back when the error rate climbs.",
    look: LOOKS.ops,
    provider: "opencode",
    model: "sonnet-5.5",
    status: "error",
    tools: ["Bash", "WebFetch"],
    connectors: ["sentry", "cloudflare"],
  },
  {
    id: "scout",
    name: "Scout",
    role: "Research",
    description: "Searches the web and the docs, then writes a short brief with its sources.",
    look: LOOKS.scout,
    provider: "claude",
    model: "sonnet-5.5",
    status: "done",
    tools: ["WebSearch", "WebFetch", "Read", "Write"],
    skills: ["deep-research"],
  },
  {
    id: "triage",
    name: "Triage",
    role: "Issue inbox",
    description: "Labels new issues, finds duplicates and asks the reporter for what is missing.",
    look: LOOKS.triage,
    provider: "antigravity",
    model: "gemini-3-pro",
    status: "working",
    tools: ["Read", "Grep", "Task"],
    connectors: ["linear"],
  },
  {
    id: "writer",
    name: "Docs writer",
    role: "Documentation",
    description: "Keeps the README and the changelog true.",
    look: LOOKS.writer,
    provider: "claude",
    model: "haiku-5.5",
    effort: "low",
    status: "idle",
    tools: ["Read", "Edit"],
    disabled: true,
  },
];

/** What the working agents do, in turn: the strip slides from one to the next. */
const SCRIPT: Record<string, AgentActivity[]> = {
  builder: [
    { action: "think", label: "Planning the migration" },
    { action: "tool", label: "Reading 3 files" },
    { action: "write", label: "Editing session-store.ts" },
    { action: "tool", label: "Running the tests" },
  ],
  triage: [
    { action: "search", label: "Looking for duplicates" },
    { action: "think", label: "Weighing the labels" },
    { action: "write", label: "Asking for a repro" },
  ],
};

function useScript(id: string, every = 2600) {
  const steps = SCRIPT[id];
  const [at, setAt] = React.useState(0);
  React.useEffect(() => {
    if (!steps) return;
    const timer = window.setInterval(() => setAt((n) => (n + 1) % steps.length), every);
    return () => window.clearInterval(timer);
  }, [steps, every]);
  return steps?.[at];
}

function Menu({ name }: { name: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton size="xs" label={`Actions for ${name}`}>
          <Ellipsis />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>Launch</DropdownMenuItem>
        <DropdownMenuItem>Edit</DropdownMenuItem>
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LiveCard({
  agent,
  selected,
  onSelect,
  variant,
}: {
  agent: AgentSummary;
  selected?: boolean;
  onSelect?: (agent: AgentSummary) => void;
  variant?: "default" | "compact" | "feature";
}) {
  const activity = useScript(agent.id);
  return (
    <AgentCardSummary
      agent={agent}
      {...(variant ? { variant } : {})}
      {...(activity ? { activity } : {})}
      {...(selected === undefined ? {} : { selected })}
      {...(onSelect ? { onSelect } : {})}
      actions={<Menu name={agent.name} />}
      layoutId={`agent-${agent.id}-${variant ?? "default"}`}
    />
  );
}

export const layout = "padded";

export default function AgentCardDemo() {
  const [selected, setSelected] = React.useState("builder");
  return (
    <AgentCardGroup className="grid w-full grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-4">
      {AGENTS.slice(0, 4).map((agent) => (
        <LiveCard key={agent.id} agent={agent} selected={selected === agent.id} onSelect={(a) => setSelected(a.id)} />
      ))}
    </AgentCardGroup>
  );
}

function CompactList() {
  const [selected, setSelected] = React.useState("reviewer");
  return (
    <AgentCardGroup className="flex w-full max-w-xl flex-col gap-0.5">
      {AGENTS.map((agent) => (
        <LiveCard
          key={agent.id}
          agent={agent}
          variant="compact"
          selected={selected === agent.id}
          onSelect={(a) => setSelected(a.id)}
        />
      ))}
    </AgentCardGroup>
  );
}

function Features() {
  return (
    <AgentCardGroup className="grid w-full grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
      {AGENTS.slice(0, 3).map((agent) => (
        <LiveCard key={agent.id} agent={agent} variant="feature" />
      ))}
    </AgentCardGroup>
  );
}

function ByHand() {
  const activity = useScript("builder", 2200);
  return (
    <AgentCard className="w-full max-w-sm" color={agentColorOf(LOOKS.builder)}>
      <AgentCardTrigger aria-label="Open Builder" />
      <AgentCardHeader>
        <AgentCardAvatar name="Builder" look={LOOKS.builder} status="working" />
        <AgentCardHeading>
          <AgentCardTitle>Builder</AgentCardTitle>
          <AgentCardRole>Implementation</AgentCardRole>
        </AgentCardHeading>
      </AgentCardHeader>
      {activity ? <AgentCardActivity action={activity.action} label={activity.label} trailing="4m 12s" /> : null}
      <AgentCardDescription>Implements a ticket end to end, tests first.</AgentCardDescription>
      <AgentCardStats>
        <AgentCardStat label="Sessions" value="42" />
        <AgentCardStat label="Tokens" value="1.2M" />
        <AgentCardStat label="Success" value="94%" />
      </AgentCardStats>
      <AgentCardFooter>
        <AgentCardTools items={["Read", "Edit", "Bash", { name: "github", kind: "connector" }]} />
        <AgentCardMeta harness="claude" model="opus-5.5" />
      </AgentCardFooter>
      <AgentCardActions className="justify-end">
        <Button size="sm" variant="ghost">
          Edit
        </Button>
        <Button size="sm">
          <Play /> Launch
        </Button>
      </AgentCardActions>
    </AgentCard>
  );
}

export const variants = {
  "Compact rows": CompactList,
  "Feature, on a stage": Features,
  "Composed by hand": ByHand,
  "Picture instead of a mascot": () => (
    <AgentCardSummary
      className="w-full max-w-sm"
      agent={{
        id: "ada",
        name: "Ada",
        role: "Human teammate",
        description: "A person on the team, for comparison.",
        status: "idle",
      }}
    />
  ),
};

export const props = [
  {
    name: "AgentCard variant",
    type: '"default" | "compact" | "feature"',
    default: '"default"',
    description:
      "A card, a one-line row for lists and sidebars, or a large card with the mascot on a stage. `full` still means default.",
  },
  {
    name: "AgentCard color",
    type: "string",
    description: "The agent's colour (a theme role). agentColorOf(look) gives the look's.",
  },
  {
    name: "AgentCard glow",
    type: "boolean",
    default: "false",
    description: "A faint glow and a top hairline in the agent's colour.",
  },
  {
    name: "AgentCard interactive",
    type: "boolean",
    default: "false",
    description: "Lifts the card under the pointer.",
  },
  {
    name: "AgentCard layoutId",
    type: "string",
    description: "Shared-layout id: give the same one to the editor's container to expand the card into it.",
  },
  {
    name: "AgentCard selected",
    type: "boolean",
    description: "Selectable: highlights the card in its colour and sets aria-pressed on the trigger.",
  },
  { name: "AgentCard disabled", type: "boolean", default: "false", description: "Dims the agent; it stays openable." },
  { name: "AgentCardGroup", type: "motion div props", description: "Its cards arrive in turn (the style's stagger)." },
  {
    name: "AgentCardActivity",
    type: "{ action?; label?; status?; loader?; trailing? }",
    description: "The live strip: an ActionLoader and its shimmering label; each change slides in.",
  },
  {
    name: "AgentCardTools items",
    type: "(string | { name; kind?; icon? })[]",
    default: "max 5",
    description: "Tools, skills and connectors as icon chips; the rest folds into +N.",
  },
  {
    name: "AgentCardMeta",
    type: "{ harness?; model?; effort? }",
    description: "The harness's mark and name, then the model in mono.",
  },
  {
    name: "AgentCardActions reveal",
    type: "boolean",
    default: "false",
    description: "Hidden until hover or focus, then slides in; shown on touch screens and while a menu is open.",
  },
  {
    name: "AgentCardSummary",
    type: "{ agent: AgentSummary; variant?; activity?; onSelect?; actions?; stats?; animate?; loader? }",
    description: "A ready-made card from plain data (role, look, render, status, activity, tools, connectors…).",
  },
];
