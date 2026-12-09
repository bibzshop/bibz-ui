import * as React from "react";

import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import {
  AgentCard,
  AgentCardActions,
  AgentCardChips,
  AgentCardDescription,
  AgentCardFooter,
  AgentCardHeader,
  AgentCardHeading,
  AgentCardModel,
  AgentCardStat,
  AgentCardStats,
  AgentCardStatus,
  AgentCardSummary,
  AgentCardTitle,
  AgentCardTrigger,
  type AgentSummary,
} from "@/registry/agents/ui/agent-card";
import { AgentIcon } from "@/registry/agents/ui/agent-icon";
import { DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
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

const AGENTS: AgentSummary[] = [
  {
    id: "builder",
    name: "Builder",
    description: "Implements a ticket end to end, tests included.",
    look: DEFAULT_BOT_LOOK,
    provider: "claude",
    model: "opus-5.5",
    effort: "high",
    status: "working",
    tools: ["Read", "Edit", "Bash", "Grep"],
    skills: ["tdd"],
  },
  {
    id: "reviewer",
    name: "Reviewer",
    description: "Reads every diff before it merges and leaves comments.",
    look: { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" },
    provider: "codex",
    model: "gpt-5-codex",
    effort: "medium",
    status: "waiting",
    tools: ["Read", "Grep"],
    skills: ["code-review", "security"],
  },
  {
    id: "writer",
    name: "Docs writer",
    description: "Keeps the README and the changelog true.",
    look: { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo" },
    provider: "opencode",
    model: "sonnet-5.5",
    effort: "low",
    status: "idle",
    tools: ["Read", "Edit"],
    disabled: true,
  },
];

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
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const layout = "padded";

export default function AgentCardDemo() {
  const [selected, setSelected] = React.useState("builder");
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {AGENTS.map((agent) => (
        <AgentCardSummary
          key={agent.id}
          agent={agent}
          selected={selected === agent.id}
          onSelect={(a) => setSelected(a.id)}
          actions={<Menu name={agent.name} />}
          stats={
            <>
              <AgentCardStat label="Sessions" value={agent.id === "builder" ? 42 : 7} />
              <AgentCardStat label="This week" value={agent.id === "builder" ? "3h 12m" : "48m"} />
            </>
          }
        />
      ))}
    </div>
  );
}

function CompactList() {
  const [selected, setSelected] = React.useState("reviewer");
  return (
    <div className="flex w-full max-w-xl flex-col">
      {AGENTS.map((agent) => (
        <AgentCardSummary
          key={agent.id}
          variant="compact"
          agent={agent}
          selected={selected === agent.id}
          onSelect={(a) => setSelected(a.id)}
          actions={<Menu name={agent.name} />}
        />
      ))}
    </div>
  );
}

export const variants = {
  "Compact rows": CompactList,
  "Composed by hand": () => (
    <AgentCard className="w-full max-w-sm">
      <AgentCardTrigger aria-label="Open Builder" />
      <AgentCardHeader>
        <AgentAvatar name="Builder" look={DEFAULT_BOT_LOOK} size="lg" status="working" animate="always" />
        <AgentCardHeading>
          <AgentCardTitle>Builder</AgentCardTitle>
          <AgentCardDescription>Implements a ticket end to end.</AgentCardDescription>
        </AgentCardHeading>
        <AgentCardStatus status="working" />
      </AgentCardHeader>
      <AgentCardModel model="opus-5.5" effort="high" icon={<AgentIcon agent="claude" size="xs" />} />
      <AgentCardChips items={["Read", "Edit", "Bash", "Grep", "Glob", "WebFetch", "Task", "TodoWrite"]} max={5} />
      <AgentCardStats>
        <AgentCardStat label="Sessions" value="42" />
        <AgentCardStat label="Tokens" value="1.2M" />
        <AgentCardStat label="Success" value="94%" />
      </AgentCardStats>
      <AgentCardFooter>
        <AgentCardActions className="ms-auto">
          <Button size="sm" variant="ghost">
            Edit
          </Button>
          <Button size="sm">
            <Play /> Launch
          </Button>
        </AgentCardActions>
      </AgentCardFooter>
    </AgentCard>
  ),
  "Picture instead of a mascot": () => (
    <AgentCardSummary
      className="w-full max-w-sm"
      agent={{ id: "ada", name: "Ada", description: "A human teammate, for comparison.", status: "idle" }}
    />
  ),
};

export const props = [
  {
    name: "AgentCard variant",
    type: '"full" | "compact"',
    default: '"full"',
    description: "A card, or a flat row for a list or a sidebar.",
  },
  {
    name: "AgentCard selected",
    type: "boolean",
    description: "Selectable: highlights the card and sets aria-pressed on the trigger.",
  },
  { name: "AgentCard disabled", type: "boolean", default: "false", description: "Dims the agent; it stays openable." },
  { name: "AgentCard asChild", type: "boolean", default: "false", description: "Render the child as the card." },
  {
    name: "AgentCardTrigger",
    type: "button props & { asChild? }",
    description: "A button over the card (opens or selects it); actions stay above it.",
  },
  {
    name: "AgentCardStatus status",
    type: '"working" | "waiting" | "error" | "done" | "idle"',
    description: "A dot and its words (hidden in a narrow compact row).",
  },
  {
    name: "AgentCardModel",
    type: "{ model; effort?; icon? }",
    description: "Model and effort on one quiet line; icon: the provider's AgentIcon.",
  },
  {
    name: "AgentCardChips",
    type: "{ items?; max?; moreLabel? }",
    default: "max 6",
    description: "Tools or skills; the rest folds into +n.",
  },
  {
    name: "AgentCardSummary",
    type: "{ agent: AgentSummary; variant?; onSelect?; actions?; stats?; animate? }",
    description: "A ready-made card from plain data.",
  },
];
