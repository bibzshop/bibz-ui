import type { AgentSummary } from "@/registry/agents/ui/agent-card";
import { type BotLook, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { AgentRoster, type AgentRosterTeamData } from "@/registry/agents/ui/agent-roster";
import { Card } from "@/registry/base/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Ellipsis } from "@/registry/core/lib/icons";

const look = (patch: Partial<BotLook>): BotLook => ({ ...DEFAULT_BOT_LOOK, ...patch });

const agent = (id: string, name: string, description: string, extra: Partial<AgentSummary>): AgentSummary => ({
  id,
  name,
  description,
  ...extra,
});

const TEAMS: AgentRosterTeamData[] = [
  {
    id: "core",
    name: "Core team",
    agents: [
      agent("lead", "Lead", "Splits the work and hands it out.", {
        look: look({ hat: "crown", color: "gold" }),
        provider: "claude",
        status: "working",
      }),
      agent("builder", "Builder", "Implements a ticket end to end.", {
        look: DEFAULT_BOT_LOOK,
        provider: "claude",
        status: "working",
      }),
      agent("reviewer", "Reviewer", "Reads every diff before it merges.", {
        look: look({ head: "tv", eyes: "visor", color: "cobalt" }),
        provider: "codex",
        status: "waiting",
      }),
    ],
  },
  {
    id: "docs",
    name: "Docs team",
    agents: [
      agent("writer", "Docs writer", "Keeps the README true.", {
        look: look({ head: "round", ears: "cat", face: "glasses", color: "flamingo" }),
        provider: "opencode",
        status: "idle",
      }),
      agent("translator", "Translator", "French and English, both ways.", {
        look: look({ head: "capsule", antenna: "sprout", color: "jade" }),
        provider: "claude",
        status: "error",
      }),
    ],
  },
];

const LOOSE: AgentSummary[] = [
  agent("scratch", "Scratchpad", "A throwaway agent with no team.", { provider: "terminal", status: "done" }),
];

function Menu({ item }: { item: AgentSummary }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton size="xs" label={`Actions for ${item.name}`}>
          <Ellipsis />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>Launch</DropdownMenuItem>
        <DropdownMenuItem>Edit</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function AgentRosterDemo() {
  return (
    <Card className="w-full max-w-md gap-0 p-2">
      <AgentRoster teams={TEAMS} loose={LOOSE} defaultValue="builder" actions={(item) => <Menu item={item} />} />
    </Card>
  );
}

export const variants = {
  "A folded team shows its most urgent state": () => (
    <AgentRoster className="w-full max-w-md" teams={TEAMS} defaultCollapsed={["core", "docs"]} />
  ),
  "Narrow, like a sidebar": () => (
    <div className="w-64 rounded-(--card-radius) border border-line p-2">
      <AgentRoster teams={TEAMS} defaultValue="reviewer" />
    </div>
  ),
  Empty: () => <AgentRoster className="w-full max-w-md" teams={[]} />,
};

export const props = [
  { name: "teams", type: "{ id; name; agents: AgentSummary[] }[]", description: "The groups, in order." },
  { name: "loose", type: "AgentSummary[]", description: "Agents with no team, after the teams." },
  {
    name: "value / defaultValue / onValueChange",
    type: "string",
    description: "The selected agent id; onValueChange(id, agent).",
  },
  {
    name: "collapsed / defaultCollapsed / onCollapsedChange",
    type: "string[]",
    default: "[]",
    description: "The folded team ids.",
  },
  { name: "actions", type: "(agent) => ReactNode", description: "A menu or buttons at the end of each row." },
  {
    name: "labels",
    type: "{ active(n); toggle(team); empty; open(agent); status? }",
    description: "The words, English by default.",
  },
  {
    name: "AgentRosterTeam",
    type: "{ name; agents; open?; defaultOpen?; onOpenChange?; icon?; children? }",
    description: "One team by hand, inside AgentRosterProvider + AgentRosterRoot.",
  },
];
