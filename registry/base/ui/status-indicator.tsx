/**
 * StatusIndicator — the state of a job or an agent: a ring or a dot in the status colour, with a label.
 * Three layers: a shape (a ring that fills with `progress`, a dot, or nothing),
 * the status colour, and a text label kept for screen readers even when hidden.
 *
 * Props: `status` (`working` | `waiting` | `error` | `done` | `idle`),
 * `progress` (0–1, fills the ring), `shape` (`ring` | `dot` | `word`),
 * `label` (`auto` shows the text when the parent `@container` is wide enough,
 * `always`, `never`), `labels` (the words, English by default).
 */
import { cva } from "class-variance-authority";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export const STATUSES = ["working", "waiting", "error", "done", "idle"] as const;
export type Status = (typeof STATUSES)[number];
export type StatusShape = "ring" | "dot" | "word";
export type StatusLabelMode = "auto" | "always" | "never";

const DEFAULT_LABELS: Record<Status, string> = {
  working: "Working",
  waiting: "Waiting",
  error: "Error",
  done: "Done",
  idle: "Idle",
};

const statusColor = cva("", {
  variants: {
    status: {
      working: "text-info",
      waiting: "text-warning",
      error: "text-destructive",
      done: "text-success",
      idle: "text-muted-foreground",
    },
  },
});

/** Ring fill when the caller gives no progress. */
const DEFAULT_PROGRESS: Record<Status, number> = { working: 0.25, waiting: 0.75, error: 0, done: 1, idle: 0 };

export interface StatusIndicatorProps {
  status: Status;
  /** Progress from 0 to 1: fills the ring. */
  progress?: number;
  shape?: StatusShape;
  label?: StatusLabelMode;
  /** The words for each status. */
  labels?: Partial<Record<Status, string>>;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function Glow() {
  return <span className="absolute -inset-0.5 rounded-full bg-current opacity-20" />;
}

function StatusIndicator({
  status,
  progress,
  shape = "ring",
  label = "auto",
  labels,
  effect,
  className,
}: StatusIndicatorProps) {
  const fill = clamp01(progress ?? DEFAULT_PROGRESS[status]);
  const word = labels?.[status] ?? DEFAULT_LABELS[status];
  const text = status === "working" && progress !== undefined ? `${word} ${Math.round(fill * 100)}%` : word;

  // The `word` shape is only text: it stays visible unless asked otherwise.
  const labelVisibility =
    label === "always" || (shape === "word" && label !== "never")
      ? "not-sr-only"
      : label === "never"
        ? "sr-only"
        : "sr-only @xs:not-sr-only";

  return (
    <span
      data-slot="status-indicator"
      data-status={status}
      data-shape={shape}
      {...effectProps(effect)}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 leading-none",
        statusColor({ status }),
        effectClass(effect),
        className,
      )}
    >
      {shape === "ring" && (
        <span aria-hidden className="relative inline-flex size-3.5 shrink-0">
          {status === "waiting" && <Glow />}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={cn(
              "relative size-full -rotate-90",
              status === "working" && progress === undefined && "animate-spin motion-reduced:animate-none",
            )}
          >
            <circle
              cx="10"
              cy="10"
              r="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className={status === "error" ? undefined : "opacity-30"}
            />
            {fill > 0 && (
              <circle
                cx="10"
                cy="10"
                r="8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${fill} 1`}
              />
            )}
            {/* Told apart without the colour. The ring starts at noon, so what is inside is turned back. */}
            {status === "done" || status === "error" ? (
              <path
                d={status === "done" ? "M6.8 10.3l2.2 2.2 4.2-4.6" : "M10 6.4v4.2M10 13.5v.1"}
                transform="rotate(90 10 10)"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </svg>
        </span>
      )}
      {shape === "dot" && (
        <span aria-hidden className="relative inline-flex size-2 shrink-0">
          {status === "waiting" && <Glow />}
          <span
            className={cn(
              "relative size-full rounded-full",
              status === "idle" || status === "error" ? "bg-transparent ring-1 ring-current" : "bg-current",
              status === "working" && "animate-pulse motion-reduced:animate-none",
            )}
          />
        </span>
      )}
      <span className={cn("text-xs font-medium whitespace-nowrap tabular-nums", labelVisibility)}>{text}</span>
    </span>
  );
}

export { StatusIndicator };
