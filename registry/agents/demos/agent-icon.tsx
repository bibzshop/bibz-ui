import { AgentIcon, agentIconDefinition, registerAgentIcon } from "@/registry/agents/ui/agent-icon";

// An app registers its own marks once, at start-up.
registerAgentIcon("spark", {
  label: "Spark",
  path: "M12 1.5 14.6 9.4 22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6Z",
  tint: "var(--cat-5)",
});

const KINDS = ["claude", "codex", "opencode", "antigravity", "terminal", "spark"] as const;

export const layout = "center";

export default function AgentIconDemo() {
  return (
    <div className="grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-6">
      {KINDS.map((kind) => (
        <div key={kind} className="flex w-24 flex-col items-center gap-2.5">
          <span className="grid size-12 place-items-center rounded-(--shape-lg) border border-line bg-card surface-card">
            <AgentIcon agent={kind} size="lg" />
          </span>
          <span className="text-xs text-muted-foreground">{agentIconDefinition(kind).label}</span>
        </div>
      ))}
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-end gap-4">
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <AgentIcon key={size} agent="claude" size={size} />
      ))}
    </div>
  ),
  "Untinted, in a chip": () => (
    <div className="flex flex-wrap gap-2">
      {KINDS.slice(0, 4).map((kind) => (
        <span
          key={kind}
          className="inline-flex items-center gap-1.5 rounded-(--badge-radius) border border-line px-2 py-0.5 text-xs text-muted-foreground"
        >
          <AgentIcon agent={kind} size="xs" tinted={false} />
          {agentIconDefinition(kind).label}
        </span>
      ))}
    </div>
  ),
  "Unknown kind falls back to the terminal": () => <AgentIcon agent="unknown-harness" size="lg" />,
};

export const props = [
  {
    name: "agent",
    type: '"claude" | "codex" | "opencode" | "antigravity" | "terminal" | string',
    description: "The mark to draw; any kind registered with registerAgentIcon. Unknown: the terminal.",
  },
  { name: "size", type: '"xs" | "sm" | "md" | "lg"', default: '"md"', description: "12, 14, 16 or 20 px." },
  {
    name: "tinted",
    type: "boolean",
    default: "true",
    description: "Colour the mark with its tint role; false takes the current text colour.",
  },
  { name: "label", type: "string", description: "Accessible name; without it the icon is decorative." },
  {
    name: "registerAgentIcon(kind, def)",
    type: "(kind: string, def: { label; path? | render?; tint }) => void",
    description: "Adds or replaces a mark, once at start-up.",
  },
];
