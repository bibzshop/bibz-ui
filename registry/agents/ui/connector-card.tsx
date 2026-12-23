/**
 * ConnectorCard — the tile or row of something an agent connects to: an MCP
 * server, a skill, a plugin. Logo slot, name, a caption, a description, the
 * connection status, a toggle and an action. Adapted from Maestro
 * (`features/connectors/connector-tile.tsx`, `features/harness/library/hit-card.tsx`),
 * Leo's own code: the app's status types, RPC and i18n became props.
 *
 *   <ConnectorCard status="needs-auth" variant="row">
 *     <ConnectorCardLogo><img src={logo} alt="" /></ConnectorCardLogo>
 *     <ConnectorCardContent>
 *       <ConnectorCardTitle>Linear</ConnectorCardTitle>
 *       <ConnectorCardDescription>Issues and projects.</ConnectorCardDescription>
 *     </ConnectorCardContent>
 *     <ConnectorCardStatus />
 *     <ConnectorCardActions><Button size="sm">Connect</Button></ConnectorCardActions>
 *     <ConnectorCardTrigger aria-label="Open Linear" onClick={open} />
 *   </ConnectorCard>
 *
 * Parts: ConnectorCard (`variant` grid | row, `status`, `selected`, `labels`,
 * `asChild`), ConnectorCardTrigger (a button over the whole card, under the
 * actions; `asChild` for a link), ConnectorCardLogo (any logo; a plug by
 * default), ConnectorCardContent, ConnectorCardCaption, ConnectorCardTitle,
 * ConnectorCardDescription, ConnectorCardStatus (dot and words from `status`),
 * ConnectorCardMeta, ConnectorCardInstalls (`count`), ConnectorCardTrust
 * (`verified`), ConnectorCardActions, ConnectorCardToggle (a labelled
 * Switch), ConnectorCardAdd (the dashed "add" tile).
 */
import * as React from "react";
import { Card } from "@/registry/base/ui/card";
import { Switch } from "@/registry/base/ui/switch";
import { ArrowDownToLine, Plug, Plus, ShieldCheck } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export const CONNECTOR_STATUSES = ["connected", "needs-auth", "error", "disconnected", "available"] as const;
export type ConnectorStatus = (typeof CONNECTOR_STATUSES)[number];
export type ConnectorCardVariant = "grid" | "row";
export type ConnectorCardSize = "sm" | "default" | "lg";

export interface ConnectorCardLabels {
  status: Record<ConnectorStatus, string>;
  verified: string;
  community: string;
  installs: (count: number) => string;
}

const DEFAULT_LABELS: ConnectorCardLabels = {
  status: {
    connected: "Connected",
    "needs-auth": "Needs sign-in",
    error: "Error",
    disconnected: "Off",
    available: "Not installed",
  },
  verified: "Verified",
  community: "Community",
  installs: (count) => `${count} installs`,
};

/** The status colour: theme roles only. */
const STATUS_TONE: Record<ConnectorStatus, string> = {
  connected: "text-success",
  "needs-auth": "text-warning",
  error: "text-destructive",
  disconnected: "text-muted-foreground",
  available: "text-muted-foreground",
};

interface ConnectorCardContextValue {
  variant: ConnectorCardVariant;
  size: ConnectorCardSize;
  status: ConnectorStatus | undefined;
  labels: ConnectorCardLabels;
}

const ConnectorCardContext = React.createContext<ConnectorCardContextValue>({
  variant: "grid",
  size: "default",
  status: undefined,
  labels: DEFAULT_LABELS,
});

const useConnectorCard = () => React.useContext(ConnectorCardContext);

export interface ConnectorCardProps extends React.ComponentProps<"div"> {
  /** `grid`: a centred tile; `row`: one line in a list. */
  variant?: ConnectorCardVariant;
  /** Spacing and logo scale. Default `"default"`. */
  size?: ConnectorCardSize;
  status?: ConnectorStatus;
  /** Highlighted as the current choice (`aria-current` is the trigger's job). */
  selected?: boolean;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Partial: the status words, "Verified", "Community", the installs count. */
  labels?: Partial<Omit<ConnectorCardLabels, "status">> & { status?: Partial<Record<ConnectorStatus, string>> };
  asChild?: boolean;
}

function ConnectorCard({
  variant = "grid",
  size = "default",
  status,
  selected = false,
  effect = "inherit",
  labels,
  asChild = false,
  className,
  ...props
}: ConnectorCardProps) {
  const value = React.useMemo(
    () => ({
      variant,
      size,
      status,
      labels: { ...DEFAULT_LABELS, ...labels, status: { ...DEFAULT_LABELS.status, ...labels?.status } },
    }),
    [variant, size, status, labels],
  );
  const muted = status === "disconnected" || status === "available";
  return (
    <ConnectorCardContext.Provider value={value}>
      <Card
        asChild={asChild}
        data-slot="connector-card"
        data-variant={variant}
        data-size={size}
        data-status={status}
        data-selected={selected || undefined}
        {...effectProps(effect)}
        className={cn(
          "group/connector relative gap-0 p-0 transition-[border-color] duration-fast ease-standard hover:border-line-strong",
          "has-[[data-slot=connector-card-trigger]:focus-visible]:ring-2 has-[[data-slot=connector-card-trigger]:focus-visible]:ring-ring",
          // Chosen by its edge, not a fill: the logo and the status keep their own colours.
          "data-selected:border-primary data-selected:ring-1 data-selected:ring-primary",
          variant === "grid"
            ? cn(
                "flex-col items-center gap-2.5 text-center",
                size === "sm" ? "px-2.5 pt-3 pb-2.5" : size === "lg" ? "px-4 pt-5 pb-4" : "px-3 pt-4 pb-3",
              )
            : cn(
                "flex-row items-center text-start",
                size === "sm" ? "gap-2.5 px-2.5 py-2" : size === "lg" ? "gap-3.5 px-4 py-3" : "gap-3 px-3 py-2.5",
              ),
          muted && "[&>[data-slot=connector-card-logo]]:opacity-60",
          effectClass(effect),
          className,
        )}
        {...props}
      />
    </ConnectorCardContext.Provider>
  );
}

/** A button stretched over the card (the click that opens it); actions stay above it. */
function ConnectorCardTrigger({
  className,
  asChild = false,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="connector-card-trigger"
      {...(asChild ? {} : { type })}
      className={cn(
        "absolute inset-0 z-0 cursor-pointer rounded-[inherit] border-0 bg-transparent outline-none",
        className,
      )}
      {...props}
    />
  );
}

function ConnectorCardLogo({ className, children, ...props }: React.ComponentProps<"div">) {
  const { variant, size } = useConnectorCard();
  return (
    <div
      data-slot="connector-card-logo"
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative grid shrink-0 place-items-center overflow-hidden rounded-(--field-radius) bg-muted text-foreground",
        variant === "grid"
          ? size === "sm"
            ? "size-8 [&_svg:not([class*='size-'])]:size-4"
            : size === "lg"
              ? "size-14 [&_svg:not([class*='size-'])]:size-6"
              : "size-10 [&_svg:not([class*='size-'])]:size-5"
          : size === "sm"
            ? "size-8 [&_svg:not([class*='size-'])]:size-3.5"
            : size === "lg"
              ? "size-11 [&_svg:not([class*='size-'])]:size-5"
              : "size-9 [&_svg:not([class*='size-'])]:size-4",
        "[&>img]:size-full [&>img]:object-contain [&>img]:p-1.5",
        className,
      )}
      {...props}
    >
      {children ?? <Plug />}
    </div>
  );
}

function ConnectorCardContent({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useConnectorCard();
  return (
    <div
      data-slot="connector-card-content"
      className={cn(
        "pointer-events-none relative flex min-w-0 flex-col gap-0.5",
        variant === "grid" ? "w-full items-center" : "flex-1",
        className,
      )}
      {...props}
    />
  );
}

/** A small caption: the kind ("MCP server", "Skill") or the publisher. */
function ConnectorCardCaption({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="connector-card-caption"
      className={cn("max-w-full truncate text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function ConnectorCardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="connector-card-title"
      className={cn("max-w-full truncate text-sm font-medium", className)}
      {...props}
    />
  );
}

function ConnectorCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  const { variant } = useConnectorCard();
  return (
    <p
      data-slot="connector-card-description"
      className={cn(
        "max-w-full text-xs text-muted-foreground",
        variant === "grid" ? "line-clamp-2" : "truncate",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The status as a dot and words. On a grid tile the dot is always in the corner; the words show only
 * when the connector needs you (otherwise they go to screen readers and a tooltip).
 */
function ConnectorCardStatus({
  className,
  status: statusProp,
  ...props
}: React.ComponentProps<"span"> & { status?: ConnectorStatus }) {
  const ctx = useConnectorCard();
  const status = statusProp ?? ctx.status;
  if (status === undefined) return null;
  const word = ctx.labels.status[status];
  const grid = ctx.variant === "grid";
  const quiet = grid && status !== "needs-auth" && status !== "error";
  return (
    <span
      data-slot="connector-card-status"
      data-status={status}
      title={word}
      className={cn(
        "pointer-events-none inline-flex shrink-0 items-center gap-1.5 text-xs",
        STATUS_TONE[status],
        // Under the title, where another tile has its caption.
        grid ? (quiet ? "absolute end-3 top-3" : "-mt-2") : "relative",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          grid && !quiet && "absolute end-3 top-3",
          status === "available" || status === "disconnected" ? "ring-1 ring-current ring-inset" : "bg-current",
        )}
      />
      <span className={quiet ? "sr-only" : undefined}>{word}</span>
    </span>
  );
}

/** A line of small facts: trust, installs, the agents it works with. */
function ConnectorCardMeta({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useConnectorCard();
  return (
    <div
      data-slot="connector-card-meta"
      className={cn(
        "pointer-events-none relative flex shrink-0 items-center gap-3 text-xs text-muted-foreground [&_svg]:size-3",
        variant === "grid" && "justify-center",
        className,
      )}
      {...props}
    />
  );
}

function ConnectorCardInstalls({
  count,
  locale,
  className,
  ...props
}: React.ComponentProps<"span"> & { count: number; locale?: string }) {
  const { labels } = useConnectorCard();
  return (
    <span
      data-slot="connector-card-installs"
      title={labels.installs(count)}
      className={cn("inline-flex items-center gap-1 tabular-nums", className)}
      {...props}
    >
      <ArrowDownToLine aria-hidden="true" />
      <span aria-hidden="true">{new Intl.NumberFormat(locale, { notation: "compact" }).format(count)}</span>
      <span className="sr-only">{labels.installs(count)}</span>
    </span>
  );
}

/** "Verified" with a shield, or a quiet "Community". */
function ConnectorCardTrust({ verified, className, ...props }: React.ComponentProps<"span"> & { verified: boolean }) {
  const { labels } = useConnectorCard();
  return (
    <span
      data-slot="connector-card-trust"
      data-verified={verified || undefined}
      className={cn("inline-flex items-center gap-1", className)}
      {...props}
    >
      {verified ? <ShieldCheck aria-hidden="true" className="text-foreground" /> : null}
      {verified ? labels.verified : labels.community}
    </span>
  );
}

/** Buttons and toggles, kept above the trigger so they stay clickable. */
function ConnectorCardActions({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useConnectorCard();
  return (
    <div
      data-slot="connector-card-actions"
      className={cn(
        "relative z-10 flex shrink-0 items-center gap-2",
        variant === "grid" && "mt-1 justify-center",
        className,
      )}
      {...props}
    />
  );
}

/** A Switch with an accessible name: enable or disable the connector without opening it. */
function ConnectorCardToggle({ label, className, ...props }: React.ComponentProps<typeof Switch> & { label: string }) {
  return (
    <Switch
      data-slot="connector-card-toggle"
      aria-label={label}
      title={label}
      className={cn("relative z-10", className)}
      {...props}
    />
  );
}

/** The dashed "add" tile that ends a grid. */
function ConnectorCardAdd({
  className,
  title = "Add a server",
  description,
  icon,
  effect = "inherit",
  type = "button",
  ...props
}: Omit<React.ComponentProps<"button">, "title"> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  effect?: EffectProp;
}) {
  return (
    <button
      data-slot="connector-card-add"
      type={type}
      {...effectProps(effect)}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-(--card-radius) border border-dashed border-line bg-transparent px-3 pt-4 pb-3 text-center outline-none",
        "transition-colors duration-fast ease-standard hover:border-line-strong hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="grid size-10 place-items-center text-muted-foreground [&_svg]:size-5">
        {icon ?? <Plus />}
      </span>
      <span className="flex max-w-full flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{title}</span>
        {description ? <span className="truncate text-xs text-muted-foreground">{description}</span> : null}
      </span>
    </button>
  );
}

export {
  ConnectorCard,
  ConnectorCardActions,
  ConnectorCardAdd,
  ConnectorCardCaption,
  ConnectorCardContent,
  ConnectorCardDescription,
  ConnectorCardInstalls,
  ConnectorCardLogo,
  ConnectorCardMeta,
  ConnectorCardStatus,
  ConnectorCardTitle,
  ConnectorCardToggle,
  ConnectorCardTrigger,
  ConnectorCardTrust,
};
