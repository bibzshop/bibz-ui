/**
 * Motion, drawn: a box that plays any motion model on its children, a thumb of
 * three bars arriving, the easing curve with its two dots, the five durations
 * and the stagger of five items. Shared by the bubble's presets and the stage.
 */
import { type CSSProperties, type ReactNode, useState } from "react";
import { staggerMax } from "@/registry/core/lib/engine";
import { cn } from "@/registry/core/lib/utils";
import { type MotionModel, stageVars } from "./motion-model";

/** Re-mounts on demand, so an entrance plays again. */
export function useReplay() {
  const [key, setKey] = useState(0);
  return [key, () => setKey((k) => k + 1)] as const;
}

/** A box that plays `model` on its `.animate-enter` children, whatever the page's own motion is. */
export function MotionStage({
  model,
  speed = 1,
  className,
  children,
}: {
  model: MotionModel;
  speed?: number;
  className?: string;
  children: ReactNode;
}) {
  const { attrs, style } = stageVars(model, speed);
  return (
    <div {...attrs} style={style} className={className}>
      {children}
    </div>
  );
}

/** Three lines of "words", so a colour split or a typed reveal has edges to show. */
const THUMB_LINES = [
  [34, 22, 28],
  [26, 40],
  [18, 30, 20],
] as const;

/** Three lines arriving one after another; plays on mount and again on hover. */
export function MotionThumb({ model }: { model: MotionModel }) {
  const [key, replay] = useReplay();
  return (
    <MotionStage
      model={model}
      className="h-10 overflow-hidden rounded-sm border border-line/70 bg-surface-sunken p-1.5"
    >
      <div key={key} className="flex h-full flex-col justify-center gap-1" onMouseEnter={replay}>
        {THUMB_LINES.map((words, i) => (
          <span
            key={words.join()}
            className="animate-enter flex h-1.5 gap-1"
            style={{ "--stagger": i } as CSSProperties}
          >
            {words.map((w, j) => (
              <span key={`${w}${j}`} className="h-full rounded-full bg-primary/80" style={{ width: `${w}%` }} />
            ))}
          </span>
        ))}
      </div>
    </MotionStage>
  );
}

export function EasingCurve({ model, speed = 1, playing }: { model: MotionModel; speed?: number; playing: boolean }) {
  const ys = model.curve.map(([, y]) => y);
  const lo = Math.min(-0.1, ...ys);
  const hi = Math.max(1.1, ...ys);
  const W = 260;
  const H = 120;
  const pad = 10;
  const x = (t: number) => pad + t * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - pad * 2);
  const path = model.curve.map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const duration = Math.max(model.durations.base / speed, 120);
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-md border border-line bg-surface-sunken" role="img">
        <title>{`Easing curve: ${model.easing.title}`}</title>
        {[0, 1].map((v) => (
          <g key={v}>
            <line
              x1={pad}
              x2={W - pad}
              y1={y(v)}
              y2={y(v)}
              className="stroke-line-strong"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text x={W - pad} y={y(v) - 3} textAnchor="end" className="fill-muted-foreground font-mono text-[8px]">
              {v ? "rest" : "start"}
            </text>
          </g>
        ))}
        <path d={path} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" />
        <text x={pad} y={H - 1} className="fill-muted-foreground font-mono text-[8px]">
          0 ms
        </text>
        <text x={W - pad} y={H - 1} textAnchor="end" className="fill-muted-foreground font-mono text-[8px]">
          {model.durations.base} ms
        </text>
      </svg>
      <div className="space-y-1.5">
        {[
          { label: "even", ease: "linear" },
          { label: "eased", ease: model.easeCss },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-2">
            <span className="w-9 shrink-0 font-mono text-[10px] text-muted-foreground">{row.label}</span>
            <div className="relative h-3 flex-1">
              <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
              <span
                className={cn(
                  "absolute top-0 size-3 rounded-full",
                  row.label === "eased" ? "bg-primary" : "bg-muted-foreground/50",
                )}
                style={
                  playing
                    ? { animation: `studio-run ${duration}ms ${row.ease} infinite alternate` }
                    : { left: "calc(100% - 0.75rem)" }
                }
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const DURATION_ROWS = [
  ["instant", "tooltips, a value flipping"],
  ["fast", "hover, a pressed button"],
  ["base", "content arriving, a menu opening"],
  ["slow", "a message, a section swapping"],
  ["slower", "a sheet, a whole grid"],
] as const;

export function Timings({ model }: { model: MotionModel }) {
  const max = model.durations.slower || 1;
  return (
    <div className="space-y-1.5">
      {DURATION_ROWS.map(([key, use]) => (
        <div key={key} className="grid grid-cols-[3.25rem_minmax(0,1fr)_3.25rem] items-center gap-2 text-xs">
          <span className="font-mono text-[11px] text-foreground">{key}</span>
          <div className="space-y-0.5">
            <div className="h-1.5 rounded-full bg-surface-sunken">
              <div
                className={cn("h-1.5 rounded-full", key === "base" ? "bg-primary" : "bg-primary/45")}
                style={{ width: `${(model.durations[key] / max) * 100}%` }}
              />
            </div>
            <div className="truncate text-[10px] text-muted-foreground">{use}</div>
          </div>
          <span className="text-right font-mono text-[11px] text-muted-foreground tabular-nums">
            {model.durations[key]} ms
          </span>
        </div>
      ))}
    </div>
  );
}

export function StaggerChart({ model }: { model: MotionModel }) {
  const n = 5;
  const cap = staggerMax(model.durations.base, model.stagger);
  const delay = (i: number) => Math.min(model.stagger * i, cap);
  const total = delay(n - 1) + model.durations.base || 1;
  return (
    <div className="space-y-1">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-9 shrink-0 font-mono text-[10px] text-muted-foreground">#{i + 1}</span>
          <div className="relative h-2 flex-1 rounded-full bg-surface-sunken">
            <div
              className="absolute inset-y-0 rounded-full bg-primary/70"
              style={{
                left: `${(delay(i) / total) * 100}%`,
                width: `${(model.durations.base / total) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
      <p className="pt-0.5 text-[11px] text-muted-foreground">
        {model.stagger} ms between items: five are all in after{" "}
        <span className="font-mono text-foreground">{total} ms</span>. No item waits more than {cap} ms, so a long list
        is in within about a second.
      </p>
    </div>
  );
}
