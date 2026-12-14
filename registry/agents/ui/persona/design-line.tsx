// Line: an ink drawing that draws itself. Every part is a single monoline stroke in the page's ink
// with a faint second pass (a pencil under the pen), dark parts are hatched instead of coloured,
// and the persona's colour is printed as a flat spot slightly off register inside the outlines,
// like a two-colour riso print; details stay paper white. The face is a few strokes; the floor,
// three dashes.

import type * as React from "react";
import type { Shape, Tone } from "./anatomy";

import { shapePath } from "./geometry";
import { type PersonaDesignProps, PersonaScene } from "./scene";

const INK = "color-mix(in oklab, var(--foreground) 90%, transparent)";
/** Tones printed in their own colour rather than the persona's. */
const OWN_SPOT: ReadonlySet<Tone> = new Set([
  "gold",
  "leaf",
  "alert",
  "second",
  "second-light",
  "second-dark",
  "metal",
  "metal-dark",
  "pink",
]);
/** The sheet the drawing is on: each part hides what is behind it. */
const PAPER = "color-mix(in oklab, var(--background) 94%, var(--pb))";

export function LineDesign({ anatomy, expr, uid }: PersonaDesignProps) {
  const id = (n: string) => `${uid}-${n}`;
  let order = 0;
  const draw = (style: React.CSSProperties, extra = 0) => {
    order += 1;
    return {
      pathLength: 1,
      className: "pz-draw",
      style: { ...style, "--i": `${Math.min(1.1, order * 0.035 + extra).toFixed(2)}s` } as React.CSSProperties,
    };
  };
  /** The spot colour a shape is printed with, or none (left paper white). */
  const spotOf = (s: Shape): string | null => {
    if (s.role === "sign" || s.role === "detail") return null;
    if (s.role === "fx" || OWN_SPOT.has(s.tone)) return `var(--t-${s.tone})`;
    if (s.tone === "white") return null;
    if (s.tone === "light" || s.tone === "paper" || s.tone === "glow")
      return "color-mix(in oklab, var(--pb) 45%, var(--background))";
    return "color-mix(in oklab, var(--pb) 85%, var(--background))";
  };
  return (
    <>
      <defs>
        <pattern id={id("hatch")} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="3" style={{ stroke: INK }} strokeWidth="0.7" />
        </pattern>
      </defs>
      <PersonaScene
        anatomy={anatomy}
        expr={expr}
        painters={{
          shadow: () => (
            <g style={{ stroke: INK }} strokeWidth={1.2} strokeLinecap="round" opacity={0.55}>
              <path d="M42 113.5H58" {...draw({})} />
              <path d="M62 113.5H70" {...draw({})} />
              <path d="M74 113.5H79" {...draw({})} />
            </g>
          ),
          shape: (s) => {
            const d = shapePath(s);
            const stroke = s.kind === "line" || s.kind === "arc";
            const hatched =
              !stroke &&
              (s.tone === "dark" ||
                s.tone === "deep" ||
                s.tone === "screen" ||
                s.tone === "ink" ||
                s.tone === "second-dark");
            const spot = stroke ? null : spotOf(s);
            return (
              <>
                {stroke || s.opacity !== undefined ? null : <path d={d} style={{ fill: PAPER }} />}
                {spot ? <path d={d} data-tone style={{ fill: spot }} transform="translate(2.4 2)" /> : null}
                {hatched ? (
                  <path d={d} fill={`url(#${id("hatch")})`} opacity={s.tone === "screen" ? 0.9 : 0.6} />
                ) : null}
                <path
                  d={d}
                  fill="none"
                  strokeWidth={stroke && s.role !== "sign" ? Math.max(1.6, s.w * 0.55) : s.role === "sign" ? 1.4 : 1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  {...draw({ stroke: INK })}
                />
                {s.role === "head" || s.role === "body" ? (
                  <path
                    d={d}
                    fill="none"
                    strokeWidth={0.6}
                    opacity={0.4}
                    transform="translate(-0.9 0.7) rotate(-0.6 60 60)"
                    {...draw({ stroke: INK }, 0.2)}
                  />
                ) : null}
              </>
            );
          },
          eye: (m) => {
            const ink = m.tone ? `var(--t-${m.tone})` : anatomy.screen ? "var(--t-glow)" : INK;
            return m.mode === "stroke" ? (
              <path d={m.d} fill="none" strokeWidth={1.8} strokeLinecap="round" {...draw({ stroke: ink })} />
            ) : (
              <path d={m.d} style={{ fill: ink }} />
            );
          },
          mouth: (m) => {
            const ink = m.tone ? `var(--t-${m.tone})` : anatomy.screen ? "var(--t-glow)" : INK;
            return m.mode === "stroke" ? (
              <path
                d={m.d}
                fill="none"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                {...draw({ stroke: ink })}
              />
            ) : m.tone ? (
              <path d={m.d} style={{ fill: ink }} />
            ) : (
              <path d={m.d} fill="none" strokeWidth={1.6} {...draw({ stroke: ink })} />
            );
          },
        }}
      />
    </>
  );
}
