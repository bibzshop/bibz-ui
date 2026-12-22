/**
 * AgentRoster — a team list: agents grouped by team, each group collapsible
 * with its count; folded, it says how many are active and shows the most urgent state.
 * The rows are compact `AgentCard`s; one agent can be selected. Adapted from
 * Maestro (`features/sidebar/team-block.tsx`, `state-dot.tsx`,
 * `features/agents/agent-row.tsx`), Leo's own code.
 *
 *   <AgentRoster
 *     teams={[{ id: "core", name: "Core team", agents }]}
 *     value={selectedId}
 *     onValueChange={setSelectedId}
 *     actions={(agent) => <AgentMenu agent={agent} />}
 *   />
 *
 * Or by hand: <AgentRosterRoot> <AgentRosterTeam name="Core" agents={…}> {rows} </AgentRosterTeam> </AgentRosterRoot>.
 *
 * Parts: AgentRoster (`teams`, `value` / `defaultValue` / `onValueChange`,
 * `collapsed` / `defaultCollapsed` / `onCollapsedChange` (team ids),
 * `actions`, `labels`), AgentRosterRoot, AgentRosterTeam (`name`, `agents`,
 * `open` / `defaultOpen` / `onOpenChange`, `icon`), AgentRosterAgent,
 * AgentRosterEmpty; `mostUrgentStatus`.
 */
import * as React from "react";

import { AgentCardSummary, type AgentSummary } from "@/registry/agents/ui/agent-card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { type Status, StatusIndicator } from "@/registry/base/ui/status-indicator";
import { ChevronDown, Search } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** Most urgent first: what blocks an agent, what stopped, what moves. */
const URGENCY: readonly Status[] = ["waiting", "error", "working"];

/** The status a folded group shows: the most urgent of its agents, or none. */
export function mostUrgentStatus(statuses: Iterable<Status | undefined>): Status | undefined {
  const seen = new Set(statuses);
  return URGENCY.find((s) => seen.has(s));
}

export interface AgentRosterTeamData {
  id: string;
  name: string;
  agents: readonly AgentSummary[];
}

export interface AgentRosterLabels {
  active: (count: number) => string;
  toggle: (team: string) => string;
  empty: string;
  open: (agent: AgentSummary) => string;
  status?: Partial<Record<Status, string>>;
}

const DEFAULT_LABELS: AgentRosterLabels = {
  active: (count) => `${count} active`,
  toggle: (team) => `Show or hide ${team}`,
  empty: "No agents yet.",
  open: (agent) => `Select ${agent.name}`,
};

interface RosterContextValue {
  selected: string | undefined;
  select: (agent: AgentSummary) => void;
  actions: ((agent: AgentSummary) => React.ReactNode) | undefined;
  labels: AgentRosterLabels;
  effect: EffectProp;
  collapsible: boolean;
}

const RosterContext = React.createContext<RosterContextValue>({
  selected: undefined,
  select: () => {},
  actions: undefined,
  labels: DEFAULT_LABELS,
  effect: "inherit",
  collapsible: true,
});

function AgentRosterRoot({
  effect = "inherit",
  className,
  ...props
}: React.ComponentProps<"div"> & { effect?: EffectProp }) {
  return (
    <div
      data-slot="agent-roster"
      {...effectProps(effect)}
      className={cn("flex min-w-0 flex-col gap-1", effectClass(effect), className)}
      {...props}
    />
  );
}

const isActive = (a: AgentSummary) => a.status === "working" || a.status === "waiting";

export interface AgentRosterTeamProps extends Omit<React.ComponentProps<typeof Collapsible>, "children"> {
  name: string;
  /** For the counts and the folded dot; the rows are `children` (or made from these). */
  agents: readonly AgentSummary[];
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

/** One team: a header that folds it (name, active count, total, urgent dot), then its agents. */
function AgentRosterTeam({
  name,
  agents,
  icon,
  open,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ...props
}: AgentRosterTeamProps) {
  const { labels, collapsible } = React.useContext(RosterContext);
  const [own, setOwn] = React.useState(defaultOpen);
  const isOpen = collapsible ? (open ?? own) : true;
  const active = agents.filter(isActive).length;
  const urgent = mostUrgentStatus(agents.map((a) => a.status));
  return (
    <Collapsible
      data-slot="agent-roster-team"
      data-state={isOpen ? "open" : "closed"}
      open={isOpen}
      onOpenChange={(next) => {
        if (!collapsible) return;
        if (open === undefined) setOwn(next);
        onOpenChange?.(next);
      }}
      className={cn("flex flex-col", className)}
      {...props}
    >
      <CollapsibleTrigger
        data-slot="agent-roster-team-trigger"
        disabled={!collapsible}
        title={collapsible ? labels.toggle(name) : undefined}
        className={cn(
          "group/team flex h-8 w-full min-w-0 items-center gap-1.5 rounded-(--field-radius) border-0 bg-transparent px-2 text-start text-xs text-muted-foreground outline-none transition-colors duration-fast",
          collapsible
            ? "cursor-pointer hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            : "cursor-default",
        )}
      >
        {collapsible ? (
          <ChevronDown
            aria-hidden="true"
            className="size-3 shrink-0 transition-transform duration-fast group-data-[state=closed]/team:-rotate-90"
          />
        ) : null}
        {icon ? (
          <span aria-hidden="true" className="shrink-0 [&_svg]:size-3.5">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0 truncate font-medium text-foreground">{name}</span>
        {active > 0 && !isOpen ? (
          <span data-slot="agent-roster-team-active" className="shrink-0 tabular-nums" title={labels.active(active)}>
            · {labels.active(active)}
          </span>
        ) : null}
        <span className="ms-auto flex shrink-0 items-center gap-2">
          {!isOpen && urgent ? (
            <StatusIndicator
              status={urgent}
              shape="dot"
              label="never"
              {...(labels.status ? { labels: labels.status } : {})}
            />
          ) : null}
          <span data-slot="agent-roster-team-count" className="tabular-nums">
            {agents.length}
          </span>
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent data-slot="agent-roster-team-content" className="flex flex-col gap-px">
        {children ?? agents.map((agent) => <AgentRosterAgent key={agent.id} agent={agent} />)}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** One agent row: a compact `AgentCard`, selectable through the roster. */
function AgentRosterAgent({
  agent,
  effect,
  ...props
}: Omit<React.ComponentProps<typeof AgentCardSummary>, "variant" | "onSelect" | "selected">) {
  const { selected, select, actions, labels, effect: rosterEffect } = React.useContext(RosterContext);
  return (
    <AgentCardSummary
      variant="compact"
      agent={agent}
      selected={selected === agent.id}
      onSelect={select}
      openLabel={labels.open}
      effect={effect ?? rosterEffect}
      {...(actions ? { actions: actions(agent) } : {})}
      {...(labels.status ? { statusLabels: labels.status } : {})}
      {...props}
    />
  );
}

function AgentRosterEmpty({ className, children, ...props }: React.ComponentProps<"p">) {
  const { labels } = React.useContext(RosterContext);
  return (
    <p
      data-slot="agent-roster-empty"
      className={cn("m-0 px-2 py-3 text-sm text-muted-foreground", className)}
      {...props}
    >
      {children ?? labels.empty}
    </p>
  );
}

export interface AgentRosterProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  teams: readonly AgentRosterTeamData[];
  /** Agents with no team, listed after the teams without a header. */
  loose?: readonly AgentSummary[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (agentId: string, agent: AgentSummary) => void;
  /** Team ids that are folded. */
  collapsed?: readonly string[];
  defaultCollapsed?: readonly string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Allow collapsing team sections. Default `true`. */
  collapsible?: boolean;
  /** Show an inline search filter for agents. Default `false`. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  actions?: (agent: AgentSummary) => React.ReactNode;
  labels?: Partial<AgentRosterLabels>;
}

function AgentRoster({
  teams,
  loose = [],
  value,
  defaultValue,
  onValueChange,
  collapsed,
  defaultCollapsed = [],
  onCollapsedChange,
  collapsible = true,
  searchable = false,
  searchPlaceholder = "Filter agents…",
  effect = "inherit",
  actions,
  labels,
  children,
  ...props
}: AgentRosterProps) {
  const [ownValue, setOwnValue] = React.useState(defaultValue);
  const [ownCollapsed, setOwnCollapsed] = React.useState<readonly string[]>(defaultCollapsed);
  const [query, setQuery] = React.useState("");
  const folded = collapsed ?? ownCollapsed;
  const ctx = React.useMemo<RosterContextValue>(
    () => ({
      selected: value ?? ownValue,
      select: (agent) => {
        if (value === undefined) setOwnValue(agent.id);
        onValueChange?.(agent.id, agent);
      },
      actions,
      labels: { ...DEFAULT_LABELS, ...labels },
      effect,
      collapsible,
    }),
    [value, ownValue, onValueChange, actions, labels, effect, collapsible],
  );
  const setFolded = (id: string, open: boolean) => {
    const next = open ? folded.filter((t) => t !== id) : [...folded, id];
    if (collapsed === undefined) setOwnCollapsed(next);
    onCollapsedChange?.(next);
  };
  const q = query.trim().toLowerCase();
  const matchesAgent = (a: AgentSummary) =>
    !q ||
    a.name.toLowerCase().includes(q) ||
    (a.role?.toLowerCase().includes(q) ?? false) ||
    (a.description?.toLowerCase().includes(q) ?? false);
  const visibleTeams = q
    ? teams.map((t) => ({ ...t, agents: t.agents.filter(matchesAgent) })).filter((t) => t.agents.length > 0)
    : teams;
  const visibleLoose = q ? loose.filter(matchesAgent) : loose;
  const empty = visibleTeams.every((t) => t.agents.length === 0) && visibleLoose.length === 0;
  return (
    <RosterContext.Provider value={ctx}>
      <AgentRosterRoot effect={effect} {...props}>
        {searchable ? (
          <div className="relative mb-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-8 w-full rounded-(--field-radius) border border-input bg-field ps-8 pe-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-line-strong focus-visible:ring-[3px] focus-visible:ring-ring/25"
            />
          </div>
        ) : null}
        {visibleTeams.map((team) => (
          <AgentRosterTeam
            key={team.id}
            name={team.name}
            agents={team.agents}
            open={q ? true : !folded.includes(team.id)}
            onOpenChange={(open) => setFolded(team.id, open)}
          />
        ))}
        {visibleLoose.map((agent) => (
          <AgentRosterAgent key={agent.id} agent={agent} />
        ))}
        {empty ? <AgentRosterEmpty /> : null}
        {children}
      </AgentRosterRoot>
    </RosterContext.Provider>
  );
}

/** The roster's context without the data-driven root: for `AgentRosterRoot` composed by hand. */
function AgentRosterProvider({
  value,
  onValueChange,
  actions,
  labels,
  effect = "inherit",
  collapsible = true,
  children,
}: Pick<AgentRosterProps, "value" | "onValueChange" | "actions" | "labels" | "effect" | "collapsible"> & {
  children: React.ReactNode;
}) {
  const ctx = React.useMemo<RosterContextValue>(
    () => ({
      selected: value,
      select: (agent) => onValueChange?.(agent.id, agent),
      actions,
      labels: { ...DEFAULT_LABELS, ...labels },
      effect,
      collapsible,
    }),
    [value, onValueChange, actions, labels, effect, collapsible],
  );
  return <RosterContext.Provider value={ctx}>{children}</RosterContext.Provider>;
}

export { AgentRoster, AgentRosterAgent, AgentRosterEmpty, AgentRosterProvider, AgentRosterRoot, AgentRosterTeam };
