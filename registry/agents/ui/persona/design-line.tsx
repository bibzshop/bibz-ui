// Line: an ink drawing that draws itself. Every part is a single monoline stroke in the page's ink
// with a faint second pass (a pencil under the pen), dark parts are hatched instead of coloured,
// and one flat spot of the persona's colour is printed slightly off register behind the head and
// the body, like a two-colour riso print. The face is a few strokes; the floor, three dashes.
import type { Shape } from "./anatomy";
import type * as React from "react";

import { shapePath } from "./geometry";
import { type PersonaDesignProps, PersonaScene } from "./scene";

const INK = "var(--t-fg)";
const SPOT = new Set(["head", "body"]);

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
  const spotFill = (s: Shape) =>
    s.tone === "gold" || s.tone === "leaf" || s.tone === "alert"
      ? `var(--t-${s.tone})`
      : s.tone === "light" || s.tone === "paper" || s.tone === "glow"
        ? "color-mix(in oklab, var(--pb) 38%, transparent)"
        : "color-mix(in oklab, var(--pb) 70%, transparent)";
  return (
    <>
      <defs>
        <pattern id={id("hatch")} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="3" style={{ stroke: INK }} strokeWidth="0.7" />
        </pattern>
      </defs>
      <g transform="translate(2.6 2.2)">
        {anatomy.shapes
          .filter((s) => SPOT.has(s.role) || (s.role === "acc" && s.kind !== "line" && s.kind !== "arc"))
          .map((s) => (
            <path key={s.id} d={shapePath(s)} data-tone style={{ fill: spotFill(s) }} />
          ))}
      </g>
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
              !stroke && (s.tone === "dark" || s.tone === "deep" || s.tone === "screen" || s.tone === "ink");
            return (
              <>
                {hatched ? (
                  <path d={d} fill={`url(#${id("hatch")})`} opacity={s.tone === "screen" ? 0.9 : 0.55} />
                ) : null}
                {stroke && s.role !== "sign" ? (
                  <path
                    d={d}
                    fill="none"
                    strokeWidth={Math.max(1.6, s.w * 0.55)}
                    strokeLinecap="round"
                    {...draw({ stroke: INK })}
                  />
                ) : (
                  <path
                    d={d}
                    fill="none"
                    strokeWidth={s.role === "sign" ? 1.4 : 1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    {...draw({ stroke: INK })}
                  />
                )}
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
            const glow = anatomy.screen ? "var(--t-glow)" : INK;
            return m.mode === "stroke" ? (
              <path d={m.d} fill="none" strokeWidth={1.8} strokeLinecap="round" {...draw({ stroke: glow })} />
            ) : (
              <path d={m.d} style={{ fill: glow }} />
            );
          },
          mouth: (m) =>
            m.mode === "stroke" ? (
              <path
                d={m.d}
                fill="none"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                {...draw({ stroke: anatomy.screen ? "var(--t-glow)" : INK })}
              />
            ) : (
              <path
                d={m.d}
                fill="none"
                strokeWidth={1.6}
                {...draw({ stroke: anatomy.screen ? "var(--t-glow)" : INK })}
              />
            ),
        }}
      />
    </>
  );
}
