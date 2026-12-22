/** Motion, drawn: a box that plays any motion model on its children, three bars arriving, and an easing curve. */
import { type CSSProperties, type ReactNode, useState } from "react";
import { type MotionModel, stageVars } from "./motion-model";

/** A box that plays `model` on its `.animate-enter` children, whatever the page's own motion is. */
function MotionStage({ model, className, children }: { model: MotionModel; className?: string; children: ReactNode }) {
  const { attrs, style } = stageVars(model);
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
  const [run, setRun] = useState(0);
  return (
    <MotionStage model={model} className="h-14 overflow-hidden bg-surface-sunken p-3">
      <div aria-hidden key={run} className="flex h-full flex-col justify-center gap-1.5">
        {THUMB_LINES.map((words, i) => (
          <span
            key={words.join()}
            className="animate-enter flex h-1.5 gap-1"
            style={{ "--stagger": i } as CSSProperties}
          >
            {words.map((w, j) => (
              <span key={`${w}${j}`} className="h-full rounded-full bg-primary" style={{ width: `${w}%` }} />
            ))}
          </span>
        ))}
      </div>
      <span aria-hidden className="absolute inset-0" onPointerEnter={() => setRun((n) => n + 1)} />
    </MotionStage>
  );
}

export function EasingCurve({ model }: { model: MotionModel }) {
  const ys = model.curve.map(([, y]) => y);
  const lo = Math.min(-0.05, ...ys);
  const hi = Math.max(1.05, ...ys);
  const W = 260;
  const H = 96;
  const pad = 10;
  const x = (t: number) => pad + t * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - pad * 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-(--field-radius) bg-surface-sunken" role="img">
      <title>{`Easing curve: ${model.easing.title}`}</title>
      {[0, 1].map((v) => (
        <line
          key={v}
          x1={pad}
          x2={W - pad}
          y1={y(v)}
          y2={y(v)}
          className="stroke-line-strong"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
      ))}
      <path
        d={model.curve.map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
        fill="none"
        className="stroke-primary"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
