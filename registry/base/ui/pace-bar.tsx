"use client";

/**
 * PaceBar — progress against a target over a period, judged against the
 * calendar: a notch marks how much of the period has elapsed ("today"), and a
 * verdict says whether the value runs ahead, on track, behind, or over. "68 %
 * used" is an emergency on the 5th and fine on the 28th: the notch draws that
 * comparison instead of leaving it to the reader.
 *
 * Props: `value`, `target`, `kind` (`limit`: a budget, less is better; `goal`:
 * a saving or reading goal, more is better), `elapsed` (0–100, the share of the
 * period gone) or `start` / `end` / `now` (dates it is computed from),
 * `tolerance` (points around the notch that still count as on track, default
 * 10), `size` (`default` | `sm`), `format(value)` (the figures), `labels`.
 *
 * Parts: PaceBar (without children: header, track, caption), PaceBarHeader,
 * PaceBarTrack (the library's `progress` plus the notch), PaceBarCaption,
 * PaceBarVerdict, `usePaceBar()`; helpers `paceVerdict(percent, elapsed,
 * kind, tolerance)` and `elapsedPercent(start, end, now)`.
 *
 *   <PaceBar value={spent} target={budget} start={monthStart} end={monthEnd} format={euros} />
 *
 * From Myne's `banksy` budget bar (`budget-pulse.tsx` PaceBar, `budget-pace.ts`
 * verdict, `budget-category-row.tsx`): the notch, the ±10-point band, the role
 * fills. Generalised to any period and to goals; money and French labels removed.
 */
import * as React from "react";

import { Progress } from "@/registry/base/ui/progress";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type PaceKind = "limit" | "goal";
export type PaceVerdict = "ahead" | "on-track" | "behind" | "over";

/** Percentage of a period elapsed at `now`, 0–100 (0 before it starts, 100 once it is over). */
function elapsedPercent(start: Date, end: Date, now: Date = new Date()): number {
  const span = end.getTime() - start.getTime();
  if (span <= 0) return 100;
  return Math.min(100, Math.max(0, ((now.getTime() - start.getTime()) / span) * 100));
}

/**
 * Judges `percent` (of the target) against `elapsed` (of the period). Past 100 %
 * is `over` whatever the date. The tolerance band keeps the verdict from
 * flickering: progress arrives in lumps.
 */
function paceVerdict(percent: number, elapsed: number, kind: PaceKind = "limit", tolerance = 10): PaceVerdict {
  if (percent > 100 || (kind === "goal" && percent >= 100)) return "over";
  const lead = kind === "limit" ? elapsed - percent : percent - elapsed;
  if (lead > tolerance) return "ahead";
  if (lead < -tolerance) return "behind";
  return "on-track";
}

const FILL: Record<PaceKind, Record<PaceVerdict, string>> = {
  limit: { ahead: "bg-success", "on-track": "bg-primary", behind: "bg-warning", over: "bg-destructive-fill" },
  goal: { ahead: "bg-success", "on-track": "bg-primary", behind: "bg-warning", over: "bg-success" },
};
const TEXT: Record<PaceKind, Record<PaceVerdict, string>> = {
  limit: {
    ahead: "text-success",
    "on-track": "text-muted-foreground",
    behind: "text-warning-ink dark:text-warning",
    over: "text-destructive",
  },
  goal: {
    ahead: "text-success",
    "on-track": "text-muted-foreground",
    behind: "text-warning-ink dark:text-warning",
    over: "text-success",
  },
};

const DEFAULT_LABELS = {
  verdicts: {
    limit: { ahead: "Under pace", "on-track": "On track", behind: "Faster than pace", over: "Over the limit" },
    goal: { ahead: "Ahead of pace", "on-track": "On track", behind: "Behind pace", over: "Target reached" },
  } satisfies Record<PaceKind, Record<PaceVerdict, string>>,
  used: (percent: number, kind: PaceKind) => `${percent} % ${kind === "limit" ? "used" : "done"}`,
  elapsed: (percent: number) => `${percent} % of the period`,
  remaining: (amount: string) => `${amount} left`,
  exceeded: (amount: string) => `${amount} over`,
  today: "Today",
};
export type PaceBarLabels = typeof DEFAULT_LABELS;

export interface PaceBarProps extends React.ComponentProps<"div"> {
  value: number;
  target: number;
  kind?: PaceKind;
  elapsed?: number;
  start?: Date;
  end?: Date;
  now?: Date;
  tolerance?: number;
  size?: "default" | "sm";
  format?(value: number): string;
  labels?: Partial<PaceBarLabels>;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

interface PaceBarContextValue {
  value: number;
  target: number;
  kind: PaceKind;
  percent: number;
  elapsed: number;
  verdict: PaceVerdict;
  size: "default" | "sm";
  effect?: EffectProp;
  format(value: number): string;
  labels: PaceBarLabels;
}

const PaceBarContext = React.createContext<PaceBarContextValue | null>(null);

function usePaceBar() {
  const context = React.useContext(PaceBarContext);
  if (!context) throw new Error("PaceBar parts must be inside <PaceBar>.");
  return context;
}

const defaultFormat = (value: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value);

function PaceBar({
  value,
  target,
  kind = "limit",
  elapsed: elapsedProp,
  start,
  end,
  now,
  tolerance = 10,
  size = "default",
  format = defaultFormat,
  labels: labelsProp,
  effect,
  className,
  children,
  ...props
}: PaceBarProps) {
  const elapsed = elapsedProp ?? (start && end ? elapsedPercent(start, end, now) : 0);
  const percent = target > 0 ? (value / target) * 100 : 0;
  const verdict = paceVerdict(percent, elapsed, kind, tolerance);
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  return (
    <PaceBarContext.Provider value={{ value, target, kind, percent, elapsed, verdict, size, effect, format, labels }}>
      <div
        data-slot="pace-bar"
        data-verdict={verdict}
        data-kind={kind}
        {...effectProps(effect)}
        className={cn("grid w-full gap-1.5", effectClass(effect), className)}
        {...props}
      >
        {children ?? (
          <>
            {size === "default" ? <PaceBarHeader /> : null}
            <PaceBarTrack />
            <PaceBarCaption />
          </>
        )}
      </div>
    </PaceBarContext.Provider>
  );
}

/** "620 / 1,000" and what is left (or over). */
function PaceBarHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { value, target, kind, verdict, format, labels } = usePaceBar();
  const left = target - value;
  return (
    <div
      data-slot="pace-bar-header"
      className={cn("flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5", className)}
      {...props}
    >
      {children ?? (
        <>
          <p className="text-lg font-semibold tracking-tight tabular-nums">
            {format(value)}
            <span className="ml-1 text-sm font-normal text-muted-foreground">/ {format(target)}</span>
          </p>
          <p className={cn("text-xs font-medium tabular-nums", TEXT[kind][verdict])}>
            {left < 0 ? labels.exceeded(format(-left)) : labels.remaining(format(left))}
          </p>
        </>
      )}
    </div>
  );
}

/** The fill (the library's `progress`, coloured by the verdict) and the notch where "today" is. */
function PaceBarTrack({ className, ...props }: React.ComponentProps<"div">) {
  const { percent, elapsed, kind, verdict, size, labels } = usePaceBar();
  const verdictLabel = labels.verdicts[kind][verdict];
  const clamped = Math.min(100, Math.max(0, percent));
  const pulse = verdict === "over" || verdict === "ahead";
  const trackRing =
    verdict === "over" && kind === "limit"
      ? "ring-1 ring-destructive/30"
      : pulse
        ? "ring-1 ring-success/30"
        : undefined;

  return (
    <div data-slot="pace-bar-track" className={cn("relative", className)} {...props}>
      <Progress
        value={clamped}
        getValueLabel={() => `${labels.used(Math.round(percent), kind)}, ${verdictLabel}`}
        className={cn("bg-muted", size === "sm" ? "h-1.5" : "h-2.5", trackRing)}
        indicatorClassName={cn(
          "transition-[width,transform,background-color] duration-slow ease-enter motion-reduced:transition-none",
          FILL[kind][verdict],
        )}
      />
      {pulse && clamped > 0 ? (
        <span
          aria-hidden
          data-slot="pace-bar-pulse"
          className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden rounded-full transition-[width] duration-slow ease-enter motion-reduced:transition-none"
          style={{ width: `${clamped}%` }}
        >
          <span className="block size-full animate-pulse bg-background/20 motion-reduced:animate-none" />
        </span>
      ) : null}
      {elapsed > 0 && elapsed < 100 ? (
        <span
          data-slot="pace-bar-notch"
          title={labels.today}
          aria-hidden
          className="absolute -inset-y-0.5 w-0.5 rounded-full bg-foreground ring-2 ring-background transition-[left] duration-slow ease-enter motion-reduced:transition-none"
          style={{ left: `calc(${elapsed}% - 1px)` }}
        />
      ) : null}
    </div>
  );
}

/** The verdict in words, coloured. */
function PaceBarVerdict({ className, children, ...props }: React.ComponentProps<"span">) {
  const { kind, verdict, labels } = usePaceBar();
  return (
    <span data-slot="pace-bar-verdict" className={cn("font-medium", TEXT[kind][verdict], className)} {...props}>
      {children ?? labels.verdicts[kind][verdict]}
    </span>
  );
}

/** "62 % used · 40 % of the period · Faster than pace". */
function PaceBarCaption({ className, children, ...props }: React.ComponentProps<"p">) {
  const { percent, elapsed, kind, labels } = usePaceBar();
  return (
    <p data-slot="pace-bar-caption" className={cn("text-xs text-muted-foreground", className)} {...props}>
      {children ?? (
        <>
          {labels.used(Math.round(percent), kind)} · {labels.elapsed(Math.round(elapsed))} · <PaceBarVerdict />
        </>
      )}
    </p>
  );
}

export {
  PaceBar,
  PaceBarCaption,
  PaceBarHeader,
  PaceBarTrack,
  PaceBarVerdict,
  elapsedPercent,
  paceVerdict,
  usePaceBar,
};
