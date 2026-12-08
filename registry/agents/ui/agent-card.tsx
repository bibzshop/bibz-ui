/**
 * AgentCard — an AI agent at a glance: its face, name and role, model and
 * effort, status, tools and skills, a stats slot and an actions slot. `full`
 * is a card (the base `Card`, as `poster-card` composes it); `compact` is a
 * flat row for a list or a sidebar. Adapted from Maestro
 * (`features/agents/agent-row.tsx`, `features/sidebar/team-block.tsx`,
 * `state-dot.tsx`), Leo's own code: the app's agent, session and i18n types
 * became props.
 *
 *   <AgentCard selected={id === current}>
 *     <AgentCardTrigger aria-label="Open Reviewer" onClick={() => open(id)} />
 *     <AgentCardHeader>
 *       <AgentAvatar name="Reviewer" look={look} />
 *       <AgentCardHeading>
 *         <AgentCardTitle>Reviewer</AgentCardTitle>
 *         <AgentCardDescription>Reads every diff before it merges.</AgentCardDescription>
 *       </AgentCardHeading>
 *       <AgentCardStatus status="working" />
 *     </AgentCardHeader>
 *     <AgentCardModel model="Opus 4.5" effort="high" icon={<AgentIcon agent="claude" size="xs" />} />
 *     <AgentCardChips items={["Read", "Grep", "Bash"]} />
 *   </AgentCard>
 *
 * Or from data: `<AgentCardSummary agent={agent} variant="compact" onSelect={…} actions={…} />`.
 *
 * Parts: AgentCard (`variant` full | compact, `selected`, `disabled`,
 * `asChild`), AgentCardTrigger (a button over the card, under the actions),
 * AgentCardHeader, AgentCardHeading, AgentCardTitle, AgentCardDescription,
 * AgentCardStatus (`status`, `labels`), AgentCardModel (`model`, `effort`,
 * `icon`), AgentCardChips (`items`, `max`, or children), AgentCardChip,
 * AgentCardStats, AgentCardStat (`label`, `value`), AgentCardActions,
 * AgentCardFooter, AgentCardSummary.
 */
import * as React from "react";
import { Slot } from "radix-ui";

import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import { AgentIcon } from "@/registry/agents/ui/agent-icon";
import type { BotLook } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Card } from "@/registry/base/ui/card";
import { type Status, StatusIndicator } from "@/registry/base/ui/status-indicator";
import { Cpu, Gauge } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type AgentCardVariant = "full" | "compact";

interface AgentCardContextValue {
  variant: AgentCardVariant;
  selected: boolean | undefined;
}

const AgentCardContext = React.createContext<AgentCardContextValue>({ variant: "full", selected: undefined });
const useAgentCard = () => React.useContext(AgentCardContext);

export interface AgentCardProps extends React.ComponentProps<"div"> {
  variant?: AgentCardVariant;
  /** Selectable: the trigger says `aria-pressed`, the card is highlighted. */
  selected?: boolean;
  /** A disabled agent: dimmed, still openable. */
  disabled?: boolean;
  asChild?: boolean;
}

function AgentCard({
  variant = "full",
  selected,
  disabled = false,
  asChild = false,
  className,
  ...props
}: AgentCardProps) {
  const value = React.useMemo(() => ({ variant, selected }), [variant, selected]);
  const shared = cn(
    "group/agent relative transition-colors duration-fast ease-standard",
    "has-[[data-slot=agent-card-trigger]:focus-visible]:ring-[3px] has-[[data-slot=agent-card-trigger]:focus-visible]:ring-ring/50",
    "data-selected:bg-selected data-selected:text-selected-foreground",
    "data-disabled:[&>*:not([data-slot=agent-card-actions])]:opacity-60",
  );
  const data = {
    "data-variant": variant,
    "data-selected": selected || undefined,
    "data-disabled": disabled || undefined,
  };
  return (
    <AgentCardContext.Provider value={value}>
      {variant === "full" ? (
        <Card
          asChild={asChild}
          data-slot="agent-card"
          {...data}
          className={cn(shared, "gap-3 px-4 py-4 hover:border-line-strong data-selected:border-primary", className)}
          {...props}
        />
      ) : (
        <CompactRoot
          asChild={asChild}
          data-slot="agent-card"
          {...data}
          className={cn(
            shared,
            "flex min-w-0 items-center gap-2.5 rounded-(--field-radius) px-2 py-1.5 text-sm hover:bg-accent/50",
            className,
          )}
          {...props}
        />
      )}
    </AgentCardContext.Provider>
  );
}

function CompactRoot({ asChild = false, ...props }: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div";
  return <Comp {...props} />;
}

/** A button stretched over the card (opens or selects it); actions stay above it. */
function AgentCardTrigger({
  className,
  asChild = false,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { selected } = useAgentCard();
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="agent-card-trigger"
      {...(asChild ? {} : { type })}
      {...(selected === undefined ? {} : { "aria-pressed": selected })}
      className={cn(
        "absolute inset-0 z-0 cursor-pointer rounded-[inherit] border-0 bg-transparent outline-none",
        className,
      )}
      {...props}
    />
  );
}

function AgentCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useAgentCard();
  return (
    <div
      data-slot="agent-card-header"
      className={cn(
        "pointer-events-none relative flex min-w-0 items-center gap-3",
        variant === "compact" && "flex-1 gap-2.5",
        className,
      )}
      {...props}
    />
  );
}

/** Title and description, stacked (full) or on one line (compact). */
function AgentCardHeading({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useAgentCard();
  return (
    <div
      data-slot="agent-card-heading"
      className={cn("flex min-w-0 flex-1", variant === "full" ? "flex-col gap-0.5" : "items-baseline gap-2", className)}
      {...props}
    />
  );
}

function AgentCardTitle({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useAgentCard();
  return (
    <div
      data-slot="agent-card-title"
      className={cn(
        "truncate font-medium",
        variant === "full" ? "text-base leading-tight" : "max-w-44 shrink-0 text-sm",
        className,
      )}
      {...props}
    />
  );
}

function AgentCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  const { variant } = useAgentCard();
  return (
    <p
      data-slot="agent-card-description"
      className={cn(
        "min-w-0 text-muted-foreground",
        variant === "full" ? "line-clamp-2 text-sm" : "truncate text-sm",
        className,
      )}
      {...props}
    />
  );
}

/** The agent's state: a dot and its words (in a compact row, the words are for screen readers only). */
function AgentCardStatus({
  status,
  labels,
  className,
}: {
  status: Status;
  labels?: Partial<Record<Status, string>>;
  className?: string;
}) {
  const { variant } = useAgentCard();
  return (
    <span data-slot="agent-card-status" className={cn("pointer-events-none relative shrink-0", className)}>
      <StatusIndicator
        status={status}
        shape="dot"
        label={variant === "full" ? "always" : "never"}
        {...(labels ? { labels } : {})}
      />
    </span>
  );
}

/** Model and effort, as one quiet line: "⚙ Opus 4.5 · ◔ high". */
function AgentCardModel({
  model,
  effort,
  icon,
  effortLabel = "Effort",
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  model: React.ReactNode;
  effort?: React.ReactNode;
  /** Replaces the chip icon: an AgentIcon of the provider, usually. */
  icon?: React.ReactNode;
  /** Screen-reader word before the effort. */
  effortLabel?: string;
}) {
  return (
    <div
      data-slot="agent-card-model"
      className={cn(
        "pointer-events-none relative flex min-w-0 shrink-0 items-center gap-2 text-xs text-muted-foreground [&_svg:not([class*='size-'])]:size-3",
        className,
      )}
      {...props}
    >
      <span className="inline-flex min-w-0 items-center gap-1">
        {icon ?? <Cpu aria-hidden="true" />}
        <span className="truncate font-mono">{model}</span>
      </span>
      {effort ? (
        <span className="inline-flex shrink-0 items-center gap-1">
          <Gauge aria-hidden="true" />
          <span className="sr-only">{effortLabel}</span>
          {effort}
        </span>
      ) : null}
    </div>
  );
}

function AgentCardChip({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="agent-card-chip"
      className={cn(
        "inline-flex h-5 max-w-40 items-center truncate rounded-(--badge-radius) border border-line px-1.5 font-mono text-xs text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Tools or skills as chips; `max` folds the rest into "+n". */
function AgentCardChips({
  items,
  max = 6,
  moreLabel = (n: number) => `+${n}`,
  className,
  children,
  ...props
}: React.ComponentProps<"ul"> & {
  items?: readonly string[];
  max?: number;
  moreLabel?: (hidden: number) => string;
}) {
  const shown = items?.slice(0, max) ?? [];
  const hidden = (items?.length ?? 0) - shown.length;
  return (
    <ul
      data-slot="agent-card-chips"
      className={cn("pointer-events-none relative m-0 flex min-w-0 list-none flex-wrap gap-1 p-0", className)}
      {...props}
    >
      {shown.map((item) => (
        <AgentCardChip key={item}>{item}</AgentCardChip>
      ))}
      {hidden > 0 ? <AgentCardChip title={items?.slice(max).join(", ")}>{moreLabel(hidden)}</AgentCardChip> : null}
      {children}
    </ul>
  );
}

function AgentCardStats({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="agent-card-stats"
      className={cn("pointer-events-none relative m-0 flex flex-wrap gap-x-5 gap-y-1", className)}
      {...props}
    />
  );
}

function AgentCardStat({
  label,
  value,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div data-slot="agent-card-stat" className={cn("flex flex-col-reverse", className)} {...props}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="m-0 text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/** Buttons and menus, kept above the trigger so they stay clickable. */
function AgentCardActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="agent-card-actions"
      className={cn("pointer-events-auto relative z-10 flex shrink-0 items-center gap-1", className)}
      {...props}
    />
  );
}

function AgentCardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="agent-card-footer"
      className={cn("relative flex items-center gap-2 border-t border-line-subtle pt-3", className)}
      {...props}
    />
  );
}

/** The plain data an `AgentCardSummary` shows. */
export interface AgentSummary {
  id: string;
  name: string;
  description?: string;
  look?: BotLook;
  avatarSrc?: string;
  /** An `AgentIcon` kind: the provider or harness. */
  provider?: string;
  model?: string;
  effort?: string;
  status?: Status;
  tools?: readonly string[];
  skills?: readonly string[];
  disabled?: boolean;
}

export interface AgentCardSummaryProps extends Omit<AgentCardProps, "children" | "onSelect"> {
  agent: AgentSummary;
  /** Opens or selects the agent; without it the card has no trigger. */
  onSelect?: (agent: AgentSummary) => void;
  /** Accessible name of the trigger. */
  openLabel?: (agent: AgentSummary) => string;
  actions?: React.ReactNode;
  stats?: React.ReactNode;
  statusLabels?: Partial<Record<Status, string>>;
  /** Animate the mascot on hover (default) or never. */
  animate?: "hover" | "always" | "never";
}

/** A ready-made card from an `AgentSummary`. */
function AgentCardSummary({
  agent,
  variant = "full",
  onSelect,
  openLabel = (a) => `Open ${a.name}`,
  actions,
  stats,
  statusLabels,
  animate,
  ...props
}: AgentCardSummaryProps) {
  const full = variant === "full";
  const chips = [...(agent.tools ?? []), ...(agent.skills ?? [])];
  return (
    <AgentCard variant={variant} disabled={agent.disabled ?? false} {...props}>
      {onSelect ? <AgentCardTrigger aria-label={openLabel(agent)} onClick={() => onSelect(agent)} /> : null}
      <AgentCardHeader>
        <AgentAvatar
          name={agent.name}
          size={full ? "lg" : "sm"}
          {...(agent.look ? { look: agent.look } : {})}
          {...(agent.avatarSrc ? { src: agent.avatarSrc } : {})}
          {...(animate ? { animate } : {})}
        />
        <AgentCardHeading>
          <AgentCardTitle>{agent.name}</AgentCardTitle>
          {agent.description ? <AgentCardDescription>{agent.description}</AgentCardDescription> : null}
        </AgentCardHeading>
        {!full && agent.provider ? (
          <AgentIcon agent={agent.provider} size="xs" tinted={false} className="text-muted-foreground" />
        ) : null}
        {agent.status ? (
          <AgentCardStatus status={agent.status} {...(statusLabels ? { labels: statusLabels } : {})} />
        ) : null}
        {full && actions ? <AgentCardActions>{actions}</AgentCardActions> : null}
      </AgentCardHeader>
      {full && agent.model ? (
        <AgentCardModel
          model={agent.model}
          effort={agent.effort}
          {...(agent.provider ? { icon: <AgentIcon agent={agent.provider} size="xs" /> } : {})}
        />
      ) : null}
      {full && chips.length > 0 ? <AgentCardChips items={chips} /> : null}
      {full && stats ? <AgentCardStats>{stats}</AgentCardStats> : null}
      {!full && actions ? <AgentCardActions>{actions}</AgentCardActions> : null}
    </AgentCard>
  );
}

export {
  AgentCard,
  AgentCardTrigger,
  AgentCardHeader,
  AgentCardHeading,
  AgentCardTitle,
  AgentCardDescription,
  AgentCardStatus,
  AgentCardModel,
  AgentCardChips,
  AgentCardChip,
  AgentCardStats,
  AgentCardStat,
  AgentCardActions,
  AgentCardFooter,
  AgentCardSummary,
};
