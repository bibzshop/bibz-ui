// What the drawn designs (paper, line) share: the order things are painted in and the groups the
// CSS motion moves — the floor shadow, the floating wrapper, the body (squash, sway), the
// anatomy's own motion groups (arms, wheels, flames, auras), the face (blinks) and the mood's sign. Each design passes its own painters for shapes, eyes and mouth.
import * as React from "react";
import type { Anatomy, Shape } from "./anatomy";
import { type Expression, signAnchor } from "./expression";
import { eyeMarks, type FaceMark, mouthMarks, type SignPart, signParts } from "./face";
import { shapeBox, shapePath } from "./geometry";
import type { PersonaLook, PersonaMood } from "./types";

export interface PersonaDesignProps {
  /** The whole look: every part, kind and colour. Colours are read as `var(--persona-*)` (see palette.ts). */
  look: PersonaLook;
  mood: PersonaMood;
  framing: "full" | "head";
  /** The shared silhouette helper; a design may ignore it and build its own geometry from `look`. */
  anatomy: Anatomy;
  expr: Expression;
  /** A unique prefix for ids of gradients, filters and patterns. */
  uid: string;
  seed: number;
  /** CSS and procedural motion allowed. */
  animate: boolean;
  /** Procedural designs: the time of a still frame (s). */
  stillAt: number;
  /** Procedural designs: drawing is allowed now (on screen). */
  live: boolean;
}

export interface ScenePainters {
  shape: (shape: Shape, index: number) => React.ReactNode;
  eye: (mark: FaceMark, index: number) => React.ReactNode;
  mouth: (mark: FaceMark, index: number) => React.ReactNode;
  shadow: () => React.ReactNode;
  /** Over the face (cheeks, glints). */
  faceExtra?: () => React.ReactNode;
  sign?: (part: SignPart, index: number) => React.ReactNode;
  /** Wraps the body group (a filter, a texture). */
  bodyProps?: React.SVGProps<SVGGElement>;
}

/** The shapes of a motion group, wrapped with its class, pivot and side. */
function group(shapes: Shape[], nodes: React.ReactNode[], key: string) {
  const first = shapes[0] as Shape;
  if (!first.anim) return <g key={key}>{nodes}</g>;
  const box = shapeBox(first);
  const [x, y] = first.origin ?? [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  return (
    <g
      key={key}
      className={`pz-g pz-g-${first.anim}`}
      style={
        {
          transformOrigin: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
          "--pz-s": x < 60 ? 1 : -1,
          animationDelay: first.delay === undefined ? undefined : `${first.delay}s`,
        } as React.CSSProperties
      }
    >
      {nodes}
    </g>
  );
}

/**
 * Paints shapes `from`–`to` with the design's painter: consecutive shapes of a group move as one,
 * `clip: "body"` shapes are cut by the body's silhouette, and a shape's opacity is applied.
 */
function paint(anatomy: Anatomy, painters: ScenePainters, clipId: string, from: number, to: number): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let i = from;
  while (i < to) {
    const first = anatomy.shapes[i] as Shape;
    let end = i + 1;
    if (first.group) while (end < to && anatomy.shapes[end]?.group === first.group) end++;
    const shapes = anatomy.shapes.slice(i, end);
    const nodes = shapes.map((s, k) => (
      <g key={s.id} data-role={s.role} opacity={s.opacity} clipPath={s.clip ? `url(#${clipId})` : undefined}>
        {painters.shape(s, i + k)}
      </g>
    ));
    out.push(group(shapes, nodes, first.group ? `g-${first.group}` : first.id));
    i = end;
  }
  return out;
}

export function PersonaScene({
  anatomy,
  expr,
  painters,
}: {
  anatomy: Anatomy;
  expr: Expression;
  painters: ScenePainters;
}) {
  const clipId = `${React.useId().replace(/[^a-zA-Z0-9]/g, "")}-body`;
  const bodyShape = anatomy.shapes.find((s) => s.id === "body");
  const eyes = anatomy.eyes.flatMap((e) => eyeMarks(e, expr.eyes));
  const mouth = mouthMarks(anatomy.mouth, expr.mouth);
  const sign = signParts(expr.sign, signAnchor(anatomy.head), [anatomy.mouth.cx, anatomy.mouth.cy]);
  const face = (
    <g key="face" data-part="face" className={expr.blink ? "pz-blink" : undefined}>
      {eyes.map((m, i) => (
        <g key={`e${i}`} className="pz-eye">
          {painters.eye(m, i)}
        </g>
      ))}
      {mouth.map((m, i) => (
        <g key={`m${i}`} className={expr.mouth === "chew" ? "pz-chew" : undefined}>
          {painters.mouth(m, i)}
        </g>
      ))}
      {painters.faceExtra?.()}
    </g>
  );
  return (
    <>
      <g className={anatomy.floats ? "pz-float-shadow" : undefined}>{painters.shadow()}</g>
      <g className={anatomy.floats ? "pz-float" : undefined}>
        <g className="pz-body" {...painters.bodyProps}>
          {bodyShape ? (
            <clipPath id={clipId}>
              <path d={shapePath(bodyShape)} />
            </clipPath>
          ) : null}
          {paint(anatomy, painters, clipId, 0, anatomy.faceAt)}
          {face}
          {paint(anatomy, painters, clipId, anatomy.faceAt, anatomy.shapes.length)}
        </g>
      </g>
      <g className="pz-sign" data-part="sign">
        {sign.map((p, i) => (
          <g key={p.shape.id} data-anim={p.anim} style={{ animationDelay: `${p.delay}s` }}>
            {painters.sign ? painters.sign(p, i) : painters.shape(p.shape, i)}
          </g>
        ))}
      </g>
    </>
  );
}

/** The fill of a tone, as a CSS colour. */
export const personaTone = (t: Shape["tone"]) => `var(--t-${t})`;
