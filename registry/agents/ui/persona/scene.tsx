// What the drawn designs (clay, paper, line) share: the order things are painted in and the groups
// the CSS motion moves — the floor shadow, the floating wrapper, the body (squash, sway), the face
// (blinks) and the mood's sign. Each design passes its own painters for shapes, eyes and mouth.
import type * as React from "react";
import type { Anatomy, Shape } from "./anatomy";
import { type Expression, signAnchor } from "./expression";
import { eyeMarks, type FaceMark, mouthMarks, type SignPart, signParts } from "./face";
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

/** Index after which the face is painted: the last head or detail shape. */
export function faceSlot(shapes: readonly Shape[]): number {
  let at = shapes.length - 1;
  for (let i = 0; i < shapes.length; i++) {
    const role = shapes[i]?.role;
    if (role === "head" || role === "detail") at = i;
  }
  return at;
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
  const slot = faceSlot(anatomy.shapes);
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
  const body: React.ReactNode[] = [];
  anatomy.shapes.forEach((s, i) => {
    body.push(<g key={s.id}>{painters.shape(s, i)}</g>);
    if (i === slot) body.push(face);
  });
  return (
    <>
      <g className={anatomy.floats ? "pz-float-shadow" : undefined}>{painters.shadow()}</g>
      <g className={anatomy.floats ? "pz-float" : undefined}>
        <g className="pz-body" {...painters.bodyProps}>
          {body}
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
