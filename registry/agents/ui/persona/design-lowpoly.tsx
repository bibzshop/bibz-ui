// Low poly: a faceted 3D figurine. The anatomy is inflated into a real mesh (see mesh.ts), turned
// a little every frame so the light slides across its flat-shaded triangles, and each mood moves
// it its own way: a slow look around when idle, nods at work, a full spin when celebrating, a
// shiver on error. The face is cut like a gem and rides the head's surface; the floor shadow is a
// flat hexagon. Colours are shade ramps of the theme tones (`--s-<tone>-<level>`).
import * as React from "react";

import type { Anatomy } from "./anatomy";
import { usePersonaFrame } from "./clock";
import type { BodyMotion } from "./expression";
import { signAnchor } from "./expression";
import { eyeMarks, type FaceMark, mouthMarks, signParts } from "./face";
import { f1, shapePath } from "./geometry";
import { buildPersonaMesh, type MeshPose, projectPersonaMesh, projectPoint, turnPoint, type V3 } from "./mesh";
import type { PersonaDesignProps } from "./scene";
import { PERSONA_SHADE_LEVELS } from "./stylesheet";

const L = PERSONA_SHADE_LEVELS;
const shade = (tone: string, level: number) => `var(--s-${tone}-${Math.max(0, Math.min(L - 1, level))})`;

type Pose = Omit<MeshPose, "pivot">;

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/** The pose a mood wants at time `t` (s). */
function targetPose(motion: BodyMotion, t: number): Pose {
  switch (motion) {
    case "breathe":
      return { yaw: 0.48 * Math.sin(t * 0.55), pitch: -0.05 + 0.05 * Math.sin(t * 0.8), roll: 0 };
    case "doze":
      return { yaw: 0.14 * Math.sin(t * 0.25), pitch: 0.18, roll: 0.07 * Math.sin(t * 0.35) };
    case "nod":
      return { yaw: 0.32 * Math.sin(t * 1.2), pitch: 0.08 + 0.07 * Math.sin(t * 5.4), roll: 0 };
    case "lean":
      return { yaw: 0.1 * Math.sin(t * 0.9), pitch: -0.16, roll: -0.06 };
    case "bounce": {
      const phase = (t % 2.6) / 2.6;
      return { yaw: phase < 0.5 ? ease(phase / 0.5) * Math.PI * 2 : 0, pitch: -0.08, roll: 0 };
    }
    case "sway":
      return { yaw: 0.28 * Math.sin(t * 0.8), pitch: -0.02, roll: 0.12 * Math.sin(t * 1.1) };
    case "bob":
      return { yaw: 0.16 * Math.sin(t * 2.2), pitch: 0.06 * Math.sin(t * 6), roll: 0 };
    case "shake":
      return {
        yaw: 0.14 * Math.sin(t * 34) * (0.5 + 0.5 * Math.sin(t * 2.4)),
        pitch: 0.05,
        roll: 0.04 * Math.sin(t * 29),
      };
  }
}

const STILL: Pose = { yaw: 0.42, pitch: -0.07, roll: 0 };

const angleStep = (from: number, to: number, k: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** A gem-cut polygon around an eye or mouth mark (its own coordinates). */
function gem(m: FaceMark): { body: string; facet: string } {
  const n = m.rx > 6 ? 8 : 6;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2 + Math.PI / n;
    pts.push([m.cx + Math.cos(a) * m.rx, m.cy + Math.sin(a) * m.ry]);
  }
  const s = (p: [number, number]) => `${f1(p[0])},${f1(p[1])}`;
  const last = pts[n - 1] as [number, number];
  const prev = pts[n - 2] as [number, number];
  return { body: pts.map(s).join(" "), facet: `${f1(m.cx)},${f1(m.cy)} ${s(prev)} ${s(last)}` };
}

function faceDepth(anatomy: Anatomy): number {
  return Math.min(anatomy.head.rx, anatomy.head.ry) * 2 * 0.42 * 0.95;
}

export function LowpolyDesign({ anatomy, expr, seed, animate, live, stillAt }: PersonaDesignProps) {
  const mesh = React.useMemo(() => buildPersonaMesh(anatomy, seed), [anatomy, seed]);
  const pivot: V3 = React.useMemo(() => [anatomy.head.cx, (anatomy.head.cy + anatomy.pivot[1]) / 2, 0], [anatomy]);
  const zFace = faceDepth(anatomy);
  const marks = React.useMemo(
    () => [...anatomy.eyes.flatMap((e) => eyeMarks(e, expr.eyes)), ...mouthMarks(anatomy.mouth, expr.mouth)],
    [anatomy, expr.eyes, expr.mouth],
  );
  const pose = React.useRef<Pose>(animate ? targetPose(expr.motion, stillAt) : STILL);
  const polys = React.useRef<(SVGPolygonElement | null)[]>([]);
  const markRefs = React.useRef<(SVGGElement | null)[]>([]);
  const faceRef = React.useRef<SVGGElement | null>(null);

  const frame = (p: Pose) => {
    const full = { ...p, pivot };
    const faces = projectPersonaMesh(mesh, full, L);
    const place = marks.map((m) => {
      const q = projectPoint(turnPoint([m.cx, m.cy, zFace], full), pivot);
      const sx = Math.max(0.05, Math.cos(p.yaw));
      return `translate(${f1(q[0])} ${f1(q[1])}) rotate(${f1((p.roll * 180) / Math.PI)}) scale(${sx.toFixed(2)} 1) translate(${f1(-m.cx)} ${f1(-m.cy)})`;
    });
    return { faces, place, faceOpacity: Math.cos(p.yaw) > 0.3 ? 1 : 0 };
  };

  const first = frame(pose.current);

  usePersonaFrame(
    animate && live,
    (t) => {
      const target = targetPose(expr.motion, t);
      const cur = pose.current;
      const k = expr.motion === "bounce" ? 0.35 : 0.14;
      pose.current = {
        yaw: angleStep(cur.yaw, target.yaw, k),
        pitch: cur.pitch + (target.pitch - cur.pitch) * k,
        roll: cur.roll + (target.roll - cur.roll) * k,
      };
      const f = frame(pose.current);
      polys.current.forEach((el, i) => {
        if (!el) return;
        const face = f.faces[i];
        if (face) {
          el.setAttribute("points", face.points);
          el.style.fill = shade(face.tone, face.level);
          el.style.stroke = el.style.fill;
        } else if (el.getAttribute("points") !== "") el.setAttribute("points", "");
      });
      markRefs.current.forEach((el, i) => {
        el?.setAttribute("transform", f.place[i] ?? "");
      });
      if (faceRef.current) faceRef.current.style.opacity = String(f.faceOpacity);
    },
    30,
  );

  const sign = signParts(expr.sign, signAnchor(anatomy.head), [anatomy.mouth.cx, anatomy.mouth.cy]);
  const glow = anatomy.screen;
  const ink = glow ? "glow" : "ink";
  const shadowPts = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return `${f1(anatomy.pivot[0] + Math.cos(a) * (anatomy.floats ? 20 : 30))},${f1(113 + Math.sin(a) * 4)}`;
  }).join(" ");

  return (
    <>
      <g className={anatomy.floats ? "pz-float-shadow" : undefined}>
        <polygon points={shadowPts} fill="#000" opacity={0.16} />
      </g>
      <g className={anatomy.floats ? "pz-float" : undefined}>
        <g className="pz-body">
          <g data-part="mesh" strokeWidth={0.35} strokeLinejoin="round">
            {mesh.faces.map((_, i) => {
              const face = first.faces[i];
              const fill = face ? shade(face.tone, face.level) : undefined;
              return (
                <polygon
                  key={i}
                  ref={(el) => {
                    polys.current[i] = el;
                  }}
                  points={face?.points ?? ""}
                  style={fill ? { fill, stroke: fill } : undefined}
                />
              );
            })}
          </g>
          <g
            ref={faceRef}
            data-part="face"
            className={expr.blink ? "pz-blink" : undefined}
            style={{ opacity: first.faceOpacity, transition: "opacity .15s" }}
          >
            {marks.map((m, i) => (
              <g
                key={`${m.part}${i}`}
                ref={(el) => {
                  markRefs.current[i] = el;
                }}
                transform={first.place[i]}
              >
                <g className={m.part === "eye" ? "pz-eye" : expr.mouth === "chew" ? "pz-chew" : undefined}>
                  {m.mode === "stroke" ? (
                    <path
                      d={m.d}
                      fill="none"
                      style={{ stroke: shade(ink, glow ? 8 : 1) }}
                      strokeWidth={m.w * 1.15}
                      strokeLinejoin="miter"
                      strokeLinecap="square"
                    />
                  ) : m.part === "eye" ? (
                    <>
                      <polygon points={gem(m).body} style={{ fill: shade(ink, glow ? 8 : 1) }} />
                      <polygon points={gem(m).facet} style={{ fill: shade(ink, glow ? 9 : 5) }} />
                    </>
                  ) : (
                    <path d={m.d} style={{ fill: shade(ink, glow ? 8 : 1) }} />
                  )}
                </g>
              </g>
            ))}
          </g>
        </g>
      </g>
      <g className="pz-sign" data-part="sign">
        {sign.map((p) => {
          const line = p.shape.kind === "line" || p.shape.kind === "arc";
          return (
            <g key={p.shape.id} data-anim={p.anim} style={{ animationDelay: `${p.delay}s` }}>
              {line ? (
                <path
                  d={shapePath(p.shape)}
                  fill="none"
                  style={{ stroke: shade(p.shape.tone, 6) }}
                  strokeWidth={"w" in p.shape ? p.shape.w : 1.6}
                  strokeLinejoin="miter"
                />
              ) : (
                <path
                  d={shapePath(p.shape)}
                  style={{ fill: shade(p.shape.tone, 7), stroke: shade(p.shape.tone, 3) }}
                  strokeWidth={0.5}
                  strokeLinejoin="bevel"
                />
              )}
            </g>
          );
        })}
      </g>
    </>
  );
}
