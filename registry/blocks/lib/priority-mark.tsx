import { OctagonAlert, Signal, SignalHigh, SignalLow, SignalMedium } from "@/registry/core/lib/icons";

/**
 * Priority mark — how much a task presses, as signal bars: lit bars on the ghost of all of them, so
 * three levels compare at a glance. Urgent leaves the scale and is the only one in colour.
 *
 *   <PriorityMark priority="high" />
 */
export type PriorityLevel = "urgent" | "high" | "medium" | "low";

const LEVELS: Record<PriorityLevel, { label: string; bars?: typeof Signal }> = {
  urgent: { label: "Urgent" },
  high: { label: "High", bars: SignalHigh },
  medium: { label: "Medium", bars: SignalMedium },
  low: { label: "Low", bars: SignalLow },
};

export function PriorityMark({ priority, withLabel = false }: { priority: PriorityLevel; withLabel?: boolean }) {
  const { label, bars: Bars } = LEVELS[priority];
  const mark = (
    <span className="relative inline-flex size-3.5 shrink-0" title={withLabel ? undefined : `Priority: ${label}`}>
      {Bars ? (
        <>
          <Signal aria-hidden className="size-full opacity-25" />
          <Bars aria-hidden className="absolute inset-0 size-full text-foreground" />
        </>
      ) : (
        <OctagonAlert aria-hidden className="size-full text-destructive" />
      )}
      {!withLabel && <span className="sr-only">Priority: {label}</span>}
    </span>
  );
  if (!withLabel) return mark;
  return (
    <span className="inline-flex items-center gap-2 align-middle">
      {mark}
      {label}
    </span>
  );
}
