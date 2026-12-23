"use client";

/**
 * Run — the one visual grammar of an agent's work, so a turn reads as one timeline: every step
 * (a thought, a tool call, a delegated task, a plan) is the same row, a rail joins their icons,
 * and what is inside opens on click. `Reasoning`, `Tool`, `Task`, `Plan` and `ActivityThread` are
 * made of these parts; use them for steps of your own.
 *
 *   <Run>
 *     <RunStep>
 *       <RunRow icon={<Search />} label="Searched" detail="12 results" status="done" />
 *       <RunContent>…</RunContent>
 *     </RunStep>
 *   </Run>
 *
 * Parts: `Run` (the list; draws the rail between its children), `RunStep` (a collapsible: `open`,
 * `defaultOpen`), `RunRow` (`icon`, `verb`, `label`, `detail`, `meta` on the right, `status`,
 * `statusLabel`, `actions` outside the trigger, `static` when nothing opens), `RunContent` (lined up
 * with the label), `RunStatusMark` (`status`), `RunElapsed` (`running`: the seconds since it started).
 * `RunStep` takes `variant="card"` for a step that stands alone, outside a run.
 * Row: 28px, a 20px icon gutter, the label, then meta, status mark and chevron on one line. A step
 * that is done says it with a quiet check; only what needs the reader (a failure, a decision) is
 * coloured.
 */
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Check, ChevronRight, CircleDashed, Clock, Loader2, Minus, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type RunStatus = "queued" | "running" | "done" | "failed" | "approval" | "stopped";

export const runStatusLabels: Record<RunStatus, string> = {
  queued: "Queued",
  running: "Running",
  done: "Done",
  failed: "Failed",
  approval: "Needs your approval",
  stopped: "Stopped",
};

/** The rail: a class for your own list element (`<ol className={runRail}>`). From under a step's icon to the next one. */
export const runRail =
  "[&>*]:relative [&>*:not(:last-child)]:before:absolute [&>*:not(:last-child)]:before:top-6 [&>*:not(:last-child)]:before:-bottom-1.5 [&>*:not(:last-child)]:before:left-[15.5px] [&>*:not(:last-child)]:before:w-px [&>*:not(:last-child)]:before:bg-line";

/** The steps of a run, joined by a rail. */
export function Run({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="run" className={cn("flex min-w-0 flex-col gap-0.5", runRail, className)} {...props} />;
}

export type RunStepVariant = "row" | "card";

export function RunStep({
  className,
  variant = "row",
  effect,
  ...props
}: ComponentProps<typeof Collapsible> & {
  /** `card` boxes the step, for one that stands alone. */
  variant?: RunStepVariant | undefined;
  /** The card's material; inherits the global effect. */
  effect?: EffectProp | undefined;
}) {
  const fx = useActiveEffect(effect);
  const card = variant === "card";
  return (
    <Collapsible
      data-slot="run-step"
      data-variant={variant}
      {...(card ? effectProps(effect) : {})}
      className={cn(
        "flex min-w-0 flex-col",
        card &&
          // The row's corner runs along the card's own.
          "rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-1 shadow-(--card-shadow) [--run-row-radius:max(var(--shape-sm),calc(var(--card-radius)-0.3125rem))]",
        card && effectClass(fx),
        className,
      )}
      {...props}
    />
  );
}

const MARK: Record<RunStatus, { readonly icon: typeof Check; readonly tone: string }> = {
  queued: { icon: CircleDashed, tone: "text-subtle-foreground" },
  running: { icon: Loader2, tone: "animate-spin text-muted-foreground motion-reduced:animate-none" },
  done: { icon: Check, tone: "text-subtle-foreground" },
  failed: { icon: X, tone: "text-destructive" },
  approval: { icon: Clock, tone: "text-warning" },
  stopped: { icon: Minus, tone: "text-subtle-foreground" },
};

/** Where a step stands, as a 14px glyph with its name for a screen reader. */
export function RunStatusMark({
  status,
  label = runStatusLabels[status],
  className,
}: {
  readonly status: RunStatus;
  readonly label?: string | undefined;
  readonly className?: string | undefined;
}) {
  const { icon: Icon, tone } = MARK[status];
  return (
    <span
      data-slot="run-status"
      data-status={status}
      title={label}
      className={cn("flex size-4 shrink-0 items-center justify-center", className)}
    >
      <span key={status} className="flex animate-in fade-in-0 duration-fast ease-enter">
        <Icon aria-hidden className={cn("size-3.5", tone)} />
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export interface RunRowProps {
  /** In the gutter, 14px. */
  readonly icon?: ReactNode;
  /** Muted, before the label: "Searched", "Read". */
  readonly verb?: ReactNode;
  readonly label?: ReactNode;
  /** Muted, after the label: "12 results", a file count. */
  readonly detail?: ReactNode;
  /** On the right: a duration, a badge. */
  readonly meta?: ReactNode;
  readonly status?: RunStatus | undefined;
  /** Replaces the status mark's name. */
  readonly statusLabel?: string | undefined;
  /** Buttons after the row, outside the trigger. */
  readonly actions?: ReactNode;
  /** Nothing to open: the row is not a button. */
  readonly static?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
}

const ROW =
  "flex min-h-7 w-full min-w-0 items-center gap-2 rounded-[var(--run-row-radius,var(--shape-md))] px-1.5 text-left text-[13px] leading-5 pointer-coarse:min-h-10";
const TRIGGER =
  "outline-none transition-colors duration-fast ease-standard focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset enabled:hover:bg-accent/70";

/** One line of a run. Inside a `RunStep` it opens the step's content. */
export function RunRow({
  icon,
  verb,
  label,
  detail,
  meta,
  status,
  statusLabel,
  actions,
  static: still = false,
  disabled = false,
  className,
  ...props
}: RunRowProps & Omit<ComponentProps<"button">, keyof RunRowProps>) {
  const id = useId();
  const line = (
    <>
      <span
        aria-hidden
        data-slot="run-icon"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center text-muted-foreground [&_svg:not([class*='size-'])]:size-3.5",
          status === "failed" && "text-destructive",
          status === "approval" && "text-warning",
        )}
      >
        {icon ?? <span className="size-1.5 rounded-full bg-current" />}
      </span>
      <span id={id} className="flex min-w-0 flex-1 items-baseline gap-1.5">
        {verb ? <span className="shrink-0 text-muted-foreground">{verb}</span> : null}
        {label ? (
          <span
            data-slot="run-label"
            title={typeof label === "string" ? label : undefined}
            className="min-w-0 truncate text-foreground"
          >
            {label}
          </span>
        ) : null}
        {detail ? <span className="min-w-0 shrink-[4] truncate text-subtle-foreground text-xs">{detail}</span> : null}
      </span>
      {meta ? (
        <span
          data-slot="run-meta"
          className="flex shrink-0 items-center gap-1.5 text-subtle-foreground text-xs tabular-nums"
        >
          {meta}
        </span>
      ) : null}
      {status ? <RunStatusMark status={status} label={statusLabel} /> : null}
    </>
  );

  if (still) {
    return (
      <div data-slot="run-row" className={cn(ROW, className)} {...(props as ComponentProps<"div">)}>
        {line}
        {actions}
      </div>
    );
  }

  const chevron = (
    <ChevronRight
      aria-hidden
      data-slot="run-chevron"
      className={cn(
        "size-3.5 shrink-0 text-subtle-foreground transition-transform duration-fast ease-standard group-data-[state=open]/row:rotate-90",
        disabled && "invisible",
      )}
    />
  );

  if (!actions) {
    return (
      <CollapsibleTrigger
        data-slot="run-row"
        disabled={disabled}
        className={cn("group/row", ROW, TRIGGER, className)}
        {...props}
      >
        {line}
        {chevron}
      </CollapsibleTrigger>
    );
  }
  // A button cannot hold buttons: the trigger lies under the whole row, the actions sit on it.
  return (
    <div className="relative min-w-0">
      <CollapsibleTrigger
        data-slot="run-row"
        aria-labelledby={props["aria-label"] ? undefined : id}
        disabled={disabled}
        className={cn("peer/row absolute inset-0 rounded-[var(--run-row-radius,var(--shape-md))]", TRIGGER)}
        {...props}
      />
      <div
        className={cn(
          ROW,
          "pointer-events-none relative peer-data-[state=open]/row:[&>[data-slot=run-chevron]]:rotate-90",
          className,
        )}
      >
        {line}
        <span data-slot="run-actions" className="pointer-events-auto flex shrink-0 items-center gap-1">
          {actions}
        </span>
        {chevron}
      </div>
    </div>
  );
}

/** `14s`, `2m 05s`. */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

/** A step's own time: `0.4s`, then as `formatDuration`. */
export const formatStepTime = (ms: number) => (ms < 9_950 ? `${(ms / 1000).toFixed(1)}s` : formatDuration(ms));

/** The time since `running` became true, ticking each second. A leaf: only the figure renders again. */
export function RunElapsed({ running = true, className }: { running?: boolean; className?: string }) {
  const start = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    start.current ??= Date.now();
    const id = setInterval(() => setElapsed(Date.now() - (start.current ?? Date.now())), 1000);
    return () => clearInterval(id);
  }, [running]);
  return (
    <span data-slot="run-elapsed" className={cn("shrink-0 tabular-nums", className)}>
      {formatDuration(elapsed)}
    </span>
  );
}

/** What a step did, lined up with its label. */
export function RunContent({ className, children, ...props }: ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent data-slot="run-content" {...props}>
      <div
        className={cn(
          "min-w-0 pt-1 pr-1.5 pb-1.5 pl-[34px] text-[13px] text-muted-foreground [--run-row-radius:var(--shape-md)]",
          className,
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}
