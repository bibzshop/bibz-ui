/**
 * AgentCard — an AI agent at a glance, in clear layers: a header (face with its state ring, name,
 * role, a menu that slides in on hover), a live activity strip (what it is doing right now, with
 * an `ActionLoader`), a two-line description, and a footer (tools, skills and connectors as icon
 * chips, then the harness and the model). The agent's colour gives a faint glow and a top hairline,
 * mixed into the theme's tokens. Three variants: `default`, `compact` (one row, for lists and
 * sidebars) and `feature` (large, the mascot on a stage). Adapted from Maestro
 * (`features/agents/agent-row.tsx`, `features/sidebar/team-block.tsx`), Leo's own code.
 *
 *   <AgentCard color={agentColorOf(look)}>
 *     <AgentCardTrigger aria-label="Open Reviewer" onClick={() => open(id)} />
 *     <AgentCardHeader>
 *       <AgentCardAvatar name="Reviewer" look={look} status="working" />
 *       <AgentCardHeading>
 *         <AgentCardTitle>Reviewer</AgentCardTitle>
 *         <AgentCardRole>Code review</AgentCardRole>
 *       </AgentCardHeading>
 *       <AgentCardActions reveal>{menu}</AgentCardActions>
 *     </AgentCardHeader>
 *     <AgentCardActivity action="tool" label="Reading 3 files" />
 *     <AgentCardDescription>Reads every diff before it merges.</AgentCardDescription>
 *     <AgentCardFooter>
 *       <AgentCardTools items={["Read", "Grep", { name: "github", kind: "connector" }]} />
 *       <AgentCardMeta harness="claude" model="opus-5.5" />
 *     </AgentCardFooter>
 *   </AgentCard>
 *
 * Or from data: `<AgentCardSummary agent={agent} activity={{ action: "write", label: "Editing" }} />`;
 * in a list, wrap the cards in `AgentCardGroup` and they arrive in turn.
 *
 * Parts: AgentCard (`variant`, `selected`, `disabled`, `color`, `layoutId` for a card → editor
 * expansion, `glow`, `asChild`), AgentCardGroup, AgentCardTrigger, AgentCardHeader,
 * AgentCardAvatar, AgentCardHeading, AgentCardTitle, AgentCardRole, AgentCardDescription,
 * AgentCardStatus, AgentCardActivity (`action`, `label`, `status`), AgentCardStage (feature),
 * AgentCardTools (`items`, `max`), AgentCardMeta (`harness`, `model`, `effort`), AgentCardModel,
 * AgentCardChips, AgentCardChip, AgentCardStats, AgentCardStat, AgentCardActions (`reveal`),
 * AgentCardFooter, AgentCardSummary. Reduced motion: no lift, no slide, no spin; fades stay.
 */
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import * as React from "react";
import { AgentAvatar, type AgentAvatarProps, agentColorOf, MOOD_OF_STATUS } from "@/registry/agents/ui/agent-avatar";
import { AgentIcon, agentIconDefinition } from "@/registry/agents/ui/agent-icon";
import { AgentMascot, type BotLook, type BotRender } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Persona, type PersonaLook, personaColorOf } from "@/registry/agents/ui/persona/persona";
import { ActionLoader, type LoaderAction, type LoaderVariant } from "@/registry/ai/ui/action-loader";
import { Card } from "@/registry/base/ui/card";
import { type Status, StatusIndicator } from "@/registry/base/ui/status-indicator";
import {
  Bell,
  BookOpen,
  Bot,
  Cpu,
  FilePen,
  FileText,
  FolderSearch,
  Gauge,
  Globe,
  ListChecks,
  Pencil,
  Plug,
  ScanSearch,
  Search,
  Sparkles,
  Terminal,
  Wrench,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** `full` is the former name of `default`, still accepted. */
export type AgentCardVariant = "default" | "compact" | "feature" | "full";
type Variant = "default" | "compact" | "feature";

interface AgentCardContextValue {
  variant: Variant;
  selected: boolean | undefined;
  /** The pointer is over the card: the face wakes up. */
  hovered: boolean;
  /** Material effect inherited from `<AgentCard>`. */
  effect: EffectProp;
}

const AgentCardContext = React.createContext<AgentCardContextValue>({
  variant: "default",
  selected: undefined,
  hovered: false,
  effect: "inherit",
});
/** The card a part is in: its variant, selection and hover. */
export const useAgentCard = () => React.useContext(AgentCardContext);

/** Inside an `AgentCardGroup`, cards take their entrance from the group's stagger. */
const AgentCardGroupContext = React.createContext(false);

export interface AgentCardProps extends Omit<React.ComponentProps<"div">, "color"> {
  variant?: AgentCardVariant;
  /** Selectable: the trigger says `aria-pressed`, the card is highlighted. */
  selected?: boolean;
  /** A disabled agent: dimmed, still openable. */
  disabled?: boolean;
  /** The agent's colour (a CSS colour, a theme role); `agentColorOf(look)` gives the look's. */
  color?: string;
  /** A shared-layout id: the same id on an editor animates the card into it. */
  layoutId?: string;
  /** The faint glow and the top hairline in the agent's colour. Default true. */
  glow?: boolean;
  /** Lift the card on pointer hover (non-compact variants). Default true. */
  interactive?: boolean;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Render the child as the card (no motion then). */
  asChild?: boolean;
}

const ROOT_MOTION_OMIT = ["onAnimationStart", "onDrag", "onDragStart", "onDragEnd"] as const;
type MotionDivProps = React.ComponentProps<typeof motion.div>;

function AgentCard({
  variant: variantProp = "default",
  selected,
  disabled = false,
  color,
  layoutId,
  glow = true,
  interactive = true,
  effect = "inherit",
  asChild = false,
  className,
  style,
  children,
  onPointerEnter,
  onPointerLeave,
  ...props
}: AgentCardProps) {
  const variant: Variant = variantProp === "full" ? "default" : variantProp;
  const preset = useMotionPreset();
  const inGroup = React.useContext(AgentCardGroupContext);
  const [hovered, setHovered] = React.useState(false);
  const value = React.useMemo(() => ({ variant, selected, hovered, effect }), [variant, selected, hovered, effect]);
  const compact = variant === "compact";
  const data = {
    "data-slot": "agent-card",
    "data-variant": variant,
    "data-selected": selected || undefined,
    "data-disabled": disabled || undefined,
    ...effectProps(effect),
  };
  const classes = cn(
    "group/agent relative isolate min-w-0 outline-none",
    "has-[[data-slot=agent-card-trigger]:focus-visible]:ring-[3px] has-[[data-slot=agent-card-trigger]:focus-visible]:ring-ring/50",
    "data-disabled:[&>*:not([data-slot=agent-card-actions]):not([data-slot=agent-card-glow])]:opacity-55",
    compact
      ? "flex items-center gap-2.5 rounded-(--field-radius) px-2 py-1.5 text-sm transition-colors duration-fast ease-standard hover:bg-accent/60 data-selected:bg-[color-mix(in_oklab,var(--agent-color)_10%,var(--accent))]"
      : cn(
          "gap-3 overflow-hidden p-4 transition-[border-color,box-shadow] duration-base ease-standard",
          "hover:border-[color-mix(in_oklab,var(--agent-color)_32%,var(--border))]",
          "hover:shadow-[0_1px_2px_0_color-mix(in_oklab,var(--foreground)_6%,transparent),0_16px_32px_-18px_color-mix(in_oklab,var(--agent-color)_55%,transparent)]",
          "data-selected:border-[color-mix(in_oklab,var(--agent-color)_50%,var(--border))] data-selected:ring-2 data-selected:ring-[color-mix(in_oklab,var(--agent-color)_14%,transparent)]",
          variant === "feature" && "gap-3.5 p-3 pb-4",
        ),
    effectClass(effect),
    className,
  );
  const cssVars = { "--agent-color": color ?? "var(--primary)", ...style } as React.CSSProperties;
  const hover = {
    onPointerEnter: (event: React.PointerEvent<HTMLDivElement>) => {
      setHovered(true);
      onPointerEnter?.(event);
    },
    onPointerLeave: (event: React.PointerEvent<HTMLDivElement>) => {
      setHovered(false);
      onPointerLeave?.(event);
    },
  };
  const decoration =
    glow && !compact ? (
      <>
        <span
          aria-hidden="true"
          data-slot="agent-card-glow"
          className="pointer-events-none absolute inset-0 -z-10 opacity-70 transition-opacity duration-slow ease-standard group-hover/agent:opacity-100"
          style={{
            background:
              "radial-gradient(120% 70% at 0% 0%, color-mix(in oklab, var(--agent-color) 9%, transparent), transparent 62%)",
          }}
        />
        <span
          aria-hidden="true"
          data-slot="agent-card-hairline"
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80 transition-opacity duration-slow group-hover/agent:opacity-100"
          style={{
            background:
              "linear-gradient(90deg, transparent, color-mix(in oklab, var(--agent-color) 75%, transparent) 28%, color-mix(in oklab, var(--agent-color) 20%, transparent) 70%, transparent)",
          }}
        />
      </>
    ) : null;

  if (asChild) {
    const Root = compact ? Slot : Card;
    return (
      <AgentCardContext.Provider value={value}>
        <Root asChild {...data} className={classes} style={cssVars} {...hover} {...props}>
          {children}
        </Root>
      </AgentCardContext.Provider>
    );
  }

  const motionProps: MotionDivProps = {
    ...(layoutId ? { layoutId } : {}),
    variants: preset.variants.enter,
    ...(inGroup ? {} : { initial: "hidden", animate: "visible" }),
    ...(compact || !interactive ? {} : { whileHover: { y: -preset.lift }, transition: preset.spring.snappy }),
  };
  const rest = { ...props } as Record<string, unknown>;
  for (const key of ROOT_MOTION_OMIT) delete rest[key];
  const body = (
    <motion.div {...data} className={classes} style={cssVars} {...hover} {...motionProps} {...(rest as MotionDivProps)}>
      {decoration}
      {children}
    </motion.div>
  );
  return (
    <AgentCardContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        {compact ? (
          body
        ) : (
          <Card asChild className={classes}>
            {body}
          </Card>
        )}
      </MotionConfig>
    </AgentCardContext.Provider>
  );
}

/** A list or grid whose cards arrive in turn (the style's stagger). */
function AgentCardGroup({ className, ...props }: MotionDivProps) {
  const preset = useMotionPreset();
  return (
    <AgentCardGroupContext.Provider value>
      <MotionConfig reducedMotion="user">
        <motion.div
          data-slot="agent-card-group"
          variants={preset.variants.stagger(0, preset.stagger * 1.2)}
          initial="hidden"
          animate="visible"
          className={cn("min-w-0", className)}
          {...props}
        />
      </MotionConfig>
    </AgentCardGroupContext.Provider>
  );
}

/** A button stretched over the card (opens or selects it); actions stay above it. */
function AgentCardTrigger({
  className,
  asChild = false,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { selected } = useAgentCard();
  const Comp = asChild ? Slot : "button";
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
        variant === "feature" && "px-1",
        className,
      )}
      {...props}
    />
  );
}

/** The card's face: an `AgentAvatar` sized for the variant, woken by the card's hover. */
function AgentCardAvatar({ size, effect, ...props }: AgentAvatarProps) {
  const { variant, hovered, effect: cardEffect } = useAgentCard();
  return (
    <AgentAvatar
      size={size ?? (variant === "compact" ? "sm" : "lg")}
      awake={hovered}
      effect={effect ?? cardEffect}
      className="m-0.5"
      {...props}
    />
  );
}

/** Title and role, stacked (default, feature) or on one line (compact). */
function AgentCardHeading({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useAgentCard();
  return (
    <div
      data-slot="agent-card-heading"
      className={cn(
        "flex min-w-0 flex-1",
        variant === "compact" ? "items-baseline gap-2" : "flex-col gap-0.5",
        className,
      )}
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
        "truncate font-semibold tracking-tight",
        variant === "compact" && "max-w-44 shrink-0 text-sm font-medium",
        variant === "default" && "text-[0.9375rem] leading-tight",
        variant === "feature" && "text-lg leading-tight",
        className,
      )}
      {...props}
    />
  );
}

/** What the agent is, in a few words: "Code review", "Release manager". */
function AgentCardRole({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="agent-card-role"
      className={cn("min-w-0 truncate text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

/** The longer line: two lines at most in a card, one in a compact row. */
function AgentCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  const { variant } = useAgentCard();
  return (
    <p
      data-slot="agent-card-description"
      className={cn(
        "pointer-events-none relative m-0 min-w-0 text-sm text-muted-foreground",
        variant === "compact" ? "truncate" : "line-clamp-2 min-h-[2lh] leading-relaxed text-pretty",
        variant === "feature" && "px-1",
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
        label={variant === "compact" ? "never" : "always"}
        {...(labels ? { labels } : {})}
      />
    </span>
  );
}

/** What an agent is doing now, for the activity strip. */
export interface AgentActivity {
  action: LoaderAction;
  label: string;
}

const STATUS_ACTIVITY: Record<Status, LoaderAction | undefined> = {
  working: "think",
  waiting: "tool",
  error: "error",
  done: "success",
  idle: undefined,
};

export const DEFAULT_AGENT_STATUS_WORDS: Record<Status, string> = {
  working: "Working",
  waiting: "Waiting for you",
  error: "Stopped on an error",
  done: "Finished",
  idle: "Idle",
};

/**
 * The live strip: an `ActionLoader` and its shimmering label. Each new action or status slides in
 * over the last one. Without an action it shows the status words (`Idle`, `Waiting for you`…).
 */
function AgentCardActivity({
  action,
  label,
  status,
  loader = "dots",
  trailing,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  action?: LoaderAction;
  label?: React.ReactNode;
  status?: Status;
  /** The loader's design. */
  loader?: LoaderVariant;
  /** Right side: an elapsed time, a count. */
  trailing?: React.ReactNode;
}) {
  const { variant } = useAgentCard();
  const preset = useMotionPreset();
  const shown = action ?? (status ? STATUS_ACTIVITY[status] : undefined);
  const words = label ?? (status ? DEFAULT_AGENT_STATUS_WORDS[status] : undefined);
  const compact = variant === "compact";
  const tone =
    status === "waiting"
      ? "bg-[color-mix(in_oklab,var(--warning)_12%,transparent)] text-warning-ink dark:text-warning"
      : status === "done"
        ? "bg-[color-mix(in_oklab,var(--success)_10%,transparent)] text-foreground"
        : status === "error" || shown === "error"
          ? "bg-[color-mix(in_oklab,var(--destructive)_9%,transparent)] text-destructive"
          : "bg-[color-mix(in_oklab,var(--agent-color)_7%,var(--muted))] text-foreground";
  const key = `${shown ?? "none"}:${typeof words === "string" ? words : ""}`;
  return (
    <div
      data-slot="agent-card-activity"
      data-status={status}
      data-action={shown}
      aria-live="polite"
      className={cn(
        "pointer-events-none relative flex min-w-0 items-center overflow-hidden text-xs",
        compact ? "max-w-[45%] shrink" : cn("h-8 gap-2 rounded-(--field-radius) px-2.5", tone),
        variant === "feature" && "mx-1",
        className,
      )}
      {...props}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={key}
          className="flex min-w-0 flex-1 items-center"
          variants={preset.variants.exit}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {shown ? (
            <ActionLoader
              action={shown}
              variant={loader}
              size="sm"
              label={words}
              className={cn("min-w-0 [&_[data-slot=action-loader-label]]:truncate", compact && "text-muted-foreground")}
            />
          ) : (
            <span className="inline-flex min-w-0 items-center gap-2 text-muted-foreground">
              {status === "waiting" ? <Bell aria-hidden="true" className="size-3.5" /> : null}
              {!compact && status === "idle" ? (
                <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-60" />
              ) : null}
              <span className="truncate">{words}</span>
            </span>
          )}
        </motion.span>
      </AnimatePresence>
      {trailing && !compact ? (
        <span className="ms-auto shrink-0 ps-2 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
          {trailing}
        </span>
      ) : null}
    </div>
  );
}

/** The feature card's stage: the mascot in full, on a tinted floor. */
function AgentCardStage({
  look,
  persona,
  status,
  render,
  seed = 0,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  look?: BotLook;
  /** Drawn in its own design instead of the mascot. */
  persona?: PersonaLook;
  status?: Status;
  render?: BotRender;
  seed?: number;
}) {
  const { hovered } = useAgentCard();
  return (
    <div
      data-slot="agent-card-stage"
      className={cn(
        "pointer-events-none relative grid h-44 place-items-center overflow-hidden rounded-[calc(var(--card-radius)-0.25rem)]",
        className,
      )}
      style={{
        background:
          "radial-gradient(80% 90% at 50% 20%, color-mix(in oklab, var(--agent-color) 16%, var(--card)), color-mix(in oklab, var(--agent-color) 5%, var(--muted)) 75%)",
      }}
      {...props}
    >
      <span
        aria-hidden="true"
        className="absolute bottom-6 left-1/2 h-4 w-40 -translate-x-1/2 rounded-[50%] blur-md"
        style={{ background: "color-mix(in oklab, var(--agent-color) 22%, transparent)" }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, color-mix(in oklab, var(--agent-color) 35%, transparent), transparent)",
        }}
      />
      {persona ? (
        <Persona
          look={persona}
          mood={status ? MOOD_OF_STATUS[status] : "idle"}
          size={150}
          seed={seed}
          className={cn("relative transition-transform duration-slower ease-enter", hovered && "scale-[1.04]")}
        />
      ) : look ? (
        <AgentMascot
          look={look}
          mood={status ? MOOD_OF_STATUS[status] : "idle"}
          framing="stage"
          size={72}
          seed={seed}
          className={cn("relative transition-transform duration-slower ease-enter", hovered && "scale-[1.04]")}
          {...(render ? { render } : {})}
        />
      ) : null}
      {children}
    </div>
  );
}

/** A tool, skill or connector: a name, or a name and its icon. */
export type AgentCardAsset =
  | string
  | { name: string; kind?: "tool" | "skill" | "connector"; icon?: React.ReactNode; label?: string };

const TOOL_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  read: FileText,
  edit: Pencil,
  multiedit: Pencil,
  write: FilePen,
  bash: Terminal,
  grep: Search,
  glob: FolderSearch,
  webfetch: Globe,
  websearch: ScanSearch,
  task: Bot,
  todowrite: ListChecks,
  notebookedit: BookOpen,
};

/** The icon the card draws for a tool name; unknown tools get a wrench. */
export function agentToolIcon(name: string, kind: "tool" | "skill" | "connector" = "tool") {
  if (kind === "skill") return Sparkles;
  if (kind === "connector") return Plug;
  return TOOL_ICON[name.toLowerCase()] ?? Wrench;
}

/** Tools, skills and connectors as small icon chips; past `max`, a "+N" chip. */
function AgentCardTools({
  items,
  max = 5,
  kind = "tool",
  moreLabel = (n: number) => `+${n}`,
  className,
  ...props
}: Omit<React.ComponentProps<"ul">, "children"> & {
  items: readonly AgentCardAsset[];
  max?: number;
  /** The kind of the plain-string items. */
  kind?: "tool" | "skill" | "connector";
  moreLabel?: (hidden: number) => string;
}) {
  const all = items.map((item) => (typeof item === "string" ? { name: item, kind } : { kind, ...item }));
  const shown = all.slice(0, max);
  const hidden = all.slice(max);
  const chip =
    "inline-grid size-6 shrink-0 place-items-center rounded-[calc(var(--field-radius)-0.125rem)] border border-line bg-background/70 text-muted-foreground [&_svg]:size-3.5";
  return (
    <ul
      data-slot="agent-card-tools"
      className={cn("pointer-events-none relative m-0 flex min-w-0 list-none items-center gap-1 p-0", className)}
      {...props}
    >
      {shown.map((item) => {
        const Icon = agentToolIcon(item.name, item.kind);
        return (
          <li
            key={`${item.kind}:${item.name}`}
            data-kind={item.kind}
            title={item.label ?? item.name}
            className={cn(
              chip,
              item.kind === "connector" &&
                "border-[color-mix(in_oklab,var(--agent-color)_30%,var(--border))] text-[color-mix(in_oklab,var(--agent-color)_70%,var(--foreground))]",
              item.kind === "skill" && "border-dashed",
            )}
          >
            {item.icon ?? <Icon aria-hidden="true" />}
            <span className="sr-only">{item.label ?? item.name}</span>
          </li>
        );
      })}
      {hidden.length > 0 ? (
        <li
          title={hidden.map((h) => h.label ?? h.name).join(", ")}
          className={cn(chip, "w-auto px-1.5 font-mono text-[0.6875rem] font-medium tabular-nums")}
        >
          {moreLabel(hidden.length)}
          <span className="sr-only">: {hidden.map((h) => h.label ?? h.name).join(", ")}</span>
        </li>
      ) : null}
    </ul>
  );
}

/** The harness's mark and name, then the model in mono: "◆ Claude · opus-5.5". */
function AgentCardMeta({
  harness,
  model,
  effort,
  showName = false,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** An `AgentIcon` kind: `claude`, `codex`, `opencode`… */
  harness?: string;
  model?: React.ReactNode;
  effort?: React.ReactNode;
  /** Writes the harness's name beside its mark (else the mark alone, named for screen readers). */
  showName?: boolean;
}) {
  const { variant } = useAgentCard();
  const name = harness ? agentIconDefinition(harness).label : undefined;
  return (
    <div
      data-slot="agent-card-meta"
      className={cn(
        "pointer-events-none relative flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground",
        className,
      )}
      {...props}
    >
      {harness ? <AgentIcon agent={harness} size="xs" {...(name ? { label: name } : {})} /> : null}
      {name && (showName || !model) && variant !== "compact" ? <span className="shrink-0">{name}</span> : null}
      {name && model && showName && variant !== "compact" ? (
        <span aria-hidden="true" className="opacity-50">
          ·
        </span>
      ) : null}
      {model ? <span className="truncate font-mono text-[0.6875rem]">{model}</span> : null}
      {effort && variant !== "compact" ? (
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line px-1.5 py-px text-[0.625rem] leading-none">
          <Gauge aria-hidden="true" className="size-2.5" />
          {effort}
        </span>
      ) : null}
    </div>
  );
}

/** Model and effort, as one quiet line: "⚙ Opus 5.5 · ◔ high". */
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

/** Tools or skills as text chips; `max` folds the rest into "+n". `AgentCardTools` draws icons. */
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
  const { variant } = useAgentCard();
  return (
    <dl
      data-slot="agent-card-stats"
      className={cn(
        "pointer-events-none relative m-0 flex flex-wrap gap-x-5 gap-y-1",
        variant === "feature" && "px-1",
        className,
      )}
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
      <dt className="text-[0.6875rem] text-muted-foreground">{label}</dt>
      <dd className="m-0 text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * Buttons and menus, kept above the trigger so they stay clickable. `reveal`: hidden until the
 * card is hovered or focused, then they slide in (always shown on touch screens and while a menu
 * is open).
 */
function AgentCardActions({ className, reveal = false, ...props }: React.ComponentProps<"div"> & { reveal?: boolean }) {
  return (
    <div
      data-slot="agent-card-actions"
      data-reveal={reveal || undefined}
      className={cn(
        "pointer-events-auto relative z-10 flex shrink-0 items-center gap-1",
        reveal &&
          cn(
            "translate-x-1.5 opacity-0 transition-[opacity,translate] duration-base ease-enter",
            "group-hover/agent:translate-x-0 group-hover/agent:opacity-100",
            "group-focus-within/agent:translate-x-0 group-focus-within/agent:opacity-100",
            "has-data-[state=open]:translate-x-0 has-data-[state=open]:opacity-100",
            "[@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100",
          ),
        className,
      )}
      {...props}
    />
  );
}

function AgentCardFooter({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useAgentCard();
  return (
    <div
      data-slot="agent-card-footer"
      className={cn(
        "relative flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line-subtle pt-3",
        variant === "feature" && "mx-1",
        className,
      )}
      {...props}
    />
  );
}

/** The plain data an `AgentCardSummary` shows. */
export interface AgentSummary {
  id: string;
  name: string;
  /** A few words: "Code review". */
  role?: string;
  description?: string;
  look?: BotLook;
  /** The agent's persona: wins over `look` wherever its face is drawn. */
  persona?: PersonaLook;
  /** How the mascot is painted. */
  render?: BotRender;
  /** The identity colour (a CSS colour); the look's by default. */
  color?: string;
  avatarSrc?: string;
  /** An `AgentIcon` kind: the provider or harness. */
  provider?: string;
  model?: string;
  effort?: string;
  status?: Status;
  /** What it is doing right now (shown while it works). */
  activity?: AgentActivity;
  tools?: readonly string[];
  skills?: readonly string[];
  /** MCP servers and other connectors. */
  connectors?: readonly string[];
  disabled?: boolean;
}

export interface AgentCardSummaryProps extends Omit<AgentCardProps, "children" | "onSelect"> {
  agent: AgentSummary;
  /** Overrides `agent.activity`: what the strip shows. */
  activity?: AgentActivity;
  /** Opens or selects the agent; without it the card has no trigger. */
  onSelect?: (agent: AgentSummary) => void;
  /** Accessible name of the trigger. */
  openLabel?: (agent: AgentSummary) => string;
  actions?: React.ReactNode;
  stats?: React.ReactNode;
  statusLabels?: Partial<Record<Status, string>>;
  /** Animate the mascot on hover (default), always, or never. */
  animate?: "hover" | "always" | "never";
  /** The loader's design in the activity strip. */
  loader?: LoaderVariant;
  /** The right side of the activity strip: an elapsed time. */
  activityTrailing?: React.ReactNode;
}

/** A ready-made card from an `AgentSummary`. */
function AgentCardSummary({
  agent,
  activity: activityProp,
  variant: variantProp = "default",
  onSelect,
  openLabel = (a) => `Open ${a.name}`,
  actions,
  stats,
  statusLabels,
  animate,
  loader,
  activityTrailing,
  color,
  className,
  ...props
}: AgentCardSummaryProps) {
  const variant: Variant = variantProp === "full" ? "default" : variantProp;
  const activity = activityProp ?? agent.activity;
  const busy = agent.status === "working" || agent.status === undefined;
  const live = activity && busy ? activity : undefined;
  const statusWord = agent.status
    ? (statusLabels?.[agent.status] ?? DEFAULT_AGENT_STATUS_WORDS[agent.status])
    : undefined;
  const assets: AgentCardAsset[] = [
    ...(agent.tools ?? []).map((name) => ({ name, kind: "tool" as const })),
    ...(agent.connectors ?? []).map((name) => ({ name, kind: "connector" as const })),
    ...(agent.skills ?? []).map((name) => ({ name, kind: "skill" as const })),
  ];
  const avatar = (
    <AgentCardAvatar
      name={agent.name}
      {...(agent.look ? { look: agent.look } : {})}
      {...(agent.persona ? { persona: agent.persona } : {})}
      {...(agent.avatarSrc ? { src: agent.avatarSrc } : {})}
      {...(agent.status ? { status: agent.status } : {})}
      {...(agent.render ? { render: agent.render } : {})}
      {...(agent.color ? { color: agent.color } : {})}
      {...(animate ? { animate } : {})}
      {...(statusLabels ? { statusLabels } : {})}
    />
  );
  const strip =
    live || agent.status ? (
      <AgentCardActivity
        {...(live ? { action: live.action, label: live.label } : {})}
        {...(agent.status ? { status: agent.status } : {})}
        {...(!live && statusWord ? { label: statusWord } : {})}
        {...(loader ? { loader } : {})}
        {...(activityTrailing ? { trailing: activityTrailing } : {})}
      />
    ) : null;

  if (variant === "compact")
    return (
      <AgentCard
        variant="compact"
        disabled={agent.disabled ?? false}
        color={color ?? agent.color ?? (agent.persona ? personaColorOf(agent.persona) : agentColorOf(agent.look))}
        className={className}
        {...props}
      >
        {onSelect ? <AgentCardTrigger aria-label={openLabel(agent)} onClick={() => onSelect(agent)} /> : null}
        <AgentCardHeader>
          {avatar}
          <AgentCardHeading>
            <AgentCardTitle>{agent.name}</AgentCardTitle>
            {agent.role || agent.description ? (
              <AgentCardDescription>{agent.role ?? agent.description}</AgentCardDescription>
            ) : null}
          </AgentCardHeading>
          {live ? strip : null}
          {agent.provider ? (
            <AgentIcon agent={agent.provider} size="xs" tinted={false} className="shrink-0 text-muted-foreground" />
          ) : null}
          {agent.status && !live ? (
            <AgentCardStatus status={agent.status} {...(statusLabels ? { labels: statusLabels } : {})} />
          ) : null}
        </AgentCardHeader>
        {actions ? <AgentCardActions reveal>{actions}</AgentCardActions> : null}
      </AgentCard>
    );

  const feature = variant === "feature";
  return (
    <AgentCard
      variant={variant}
      disabled={agent.disabled ?? false}
      color={color ?? agent.color ?? (agent.persona ? personaColorOf(agent.persona) : agentColorOf(agent.look))}
      className={className}
      {...props}
    >
      {onSelect ? <AgentCardTrigger aria-label={openLabel(agent)} onClick={() => onSelect(agent)} /> : null}
      {feature ? (
        <AgentCardStage
          {...(agent.look ? { look: agent.look } : {})}
          {...(agent.persona ? { persona: agent.persona } : {})}
          {...(agent.status ? { status: agent.status } : {})}
          {...(agent.render ? { render: agent.render } : {})}
          seed={agent.name.length}
        >
          {actions ? (
            <AgentCardActions reveal className="pointer-events-auto absolute end-2 top-2">
              {actions}
            </AgentCardActions>
          ) : null}
        </AgentCardStage>
      ) : null}
      <AgentCardHeader>
        {feature ? null : avatar}
        <AgentCardHeading>
          <AgentCardTitle>{agent.name}</AgentCardTitle>
          {agent.role ? <AgentCardRole>{agent.role}</AgentCardRole> : null}
        </AgentCardHeading>
        {feature && agent.status ? (
          <AgentCardStatus status={agent.status} {...(statusLabels ? { labels: statusLabels } : {})} />
        ) : null}
        {!feature && actions ? <AgentCardActions reveal>{actions}</AgentCardActions> : null}
      </AgentCardHeader>
      {strip}
      {agent.description ? <AgentCardDescription>{agent.description}</AgentCardDescription> : null}
      {stats ? <AgentCardStats>{stats}</AgentCardStats> : null}
      {assets.length > 0 || agent.model || agent.provider ? (
        <AgentCardFooter>
          {assets.length > 0 ? <AgentCardTools items={assets} max={feature ? 6 : 4} /> : <span />}
          <AgentCardMeta
            className="shrink"
            {...(agent.provider ? { harness: agent.provider } : {})}
            {...(agent.model ? { model: agent.model } : {})}
            {...(agent.effort && feature ? { effort: agent.effort } : {})}
            showName={feature}
          />
        </AgentCardFooter>
      ) : null}
    </AgentCard>
  );
}

export {
  AgentCard,
  AgentCardActions,
  AgentCardActivity,
  AgentCardAvatar,
  AgentCardChip,
  AgentCardChips,
  AgentCardDescription,
  AgentCardFooter,
  AgentCardGroup,
  AgentCardHeader,
  AgentCardHeading,
  AgentCardMeta,
  AgentCardModel,
  AgentCardRole,
  AgentCardStage,
  AgentCardStat,
  AgentCardStats,
  AgentCardStatus,
  AgentCardSummary,
  AgentCardTitle,
  AgentCardTools,
  AgentCardTrigger,
};
