// Morph: a living drop of liquid. The body is one closed curve whose radius is redrawn every frame
// from the kind's silhouette (a ball, a squircle, a blob with ear lobes, a teardrop, a head over
// shoulders) plus travelling waves, so it never stops changing shape; moods change the waves
// (calm, busy, spiky on error), the squash and stretch (a puddle asleep, a bounce in celebration)
// and the tint. An iridescent gradient turns inside it, a glossy highlight rides on top, a soft
// glow sits behind, and the face floats in the liquid with a little lag.
import * as React from "react";

import type { Anatomy } from "./anatomy";
import { usePersonaFrame } from "./clock";
import type { BodyMotion, Expression } from "./expression";
import { signAnchor } from "./expression";
import { eyeMarks, mouthMarks, signParts } from "./face";
import { f1, type Pt, shapePath, smoothClosedPath } from "./geometry";
import type { PersonaDesignProps } from "./scene";
import { PERSONA_PARTS, type PersonaSupport } from "./types";

/** The parts the morph design draws: all of them. */
export const MORPH_SUPPORT: PersonaSupport = PERSONA_PARTS;

const N = 56;

interface Blob {
  c: Pt;
  r: (a: number, t: number) => number;
}

function blobsOf(anatomy: Anatomy): Blob[] {
  switch (anatomy.kind) {
    case "orb":
      return [{ c: [60, 58], r: () => 30 }];
    case "robot":
      return [
        {
          c: [60, 64],
          r: (a) => {
            const n = 3.6;
            return 1 / ((Math.abs(Math.cos(a)) / 36) ** n + (Math.abs(Math.sin(a)) / 33) ** n) ** (1 / n);
          },
        },
      ];
    case "entity": {
      const lobe = (a: number, at: number) => Math.exp(-(Math.atan2(Math.sin(a - at), Math.cos(a - at)) ** 2) / 0.045);
      return [
        {
          c: [60, 66],
          r: (a) =>
            30 + 15 * (lobe(a, -Math.PI / 2 - 0.72) + lobe(a, -Math.PI / 2 + 0.72)) + 3 * Math.max(0, Math.sin(a)),
        },
      ];
    }
    case "spirit":
      return [
        {
          c: [60, 58],
          r: (a, t) => {
            const down = Math.max(0, Math.sin(a));
            return 27 * (1 + 0.55 * down ** 2.4) + down ** 3 * 4 * Math.sin(a * 7 + t * 3.2);
          },
        },
      ];
    case "humanoid":
      return [
        {
          c: [60, 101],
          r: (a) => {
            const n = 2.6;
            return 1 / ((Math.abs(Math.cos(a)) / 36) ** n + (Math.abs(Math.sin(a)) / 21) ** n) ** (1 / n);
          },
        },
        { c: [60, 56], r: (a) => 23 * (1 + 0.1 * Math.sin(a) ** 2) },
      ];
  }
}

interface Wave {
  amp: number;
  spike: number;
  speed: number;
}

const WAVES: Record<BodyMotion, Wave> = {
  breathe: { amp: 1.6, spike: 0, speed: 1 },
  doze: { amp: 0.8, spike: 0, speed: 0.4 },
  nod: { amp: 2.4, spike: 0, speed: 1.8 },
  lean: { amp: 2.2, spike: 0, speed: 1.4 },
  bounce: { amp: 3, spike: 0, speed: 2.2 },
  sway: { amp: 2, spike: 0, speed: 1.1 },
  bob: { amp: 2.2, spike: 0, speed: 2 },
  shake: { amp: 1.6, spike: 2.6, speed: 2.6 },
};

interface Squash {
  sx: number;
  sy: number;
  dy: number;
  rot: number;
}

function squashAt(motion: BodyMotion, t: number): Squash {
  switch (motion) {
    case "breathe": {
      const s = 1 + 0.035 * Math.sin(t * 1.7);
      return { sx: 1 / s, sy: s, dy: 0, rot: 0 };
    }
    case "doze": {
      const s = 0.86 + 0.03 * Math.sin(t * 0.9);
      return { sx: 1.12, sy: s, dy: 0, rot: 0 };
    }
    case "nod":
      return { sx: 1, sy: 1 + 0.025 * Math.sin(t * 5), dy: 0, rot: 0.03 * Math.sin(t * 2.5) };
    case "lean":
      return { sx: 0.92, sy: 1.1, dy: -2, rot: -0.07 };
    case "bounce": {
      const p = (t % 0.9) / 0.9;
      const h = Math.sin(p * Math.PI);
      const land = Math.max(0, 1 - h * 4);
      return { sx: 1 + land * 0.16 - h * 0.06, sy: 1 - land * 0.16 + h * 0.08, dy: -h * 14, rot: 0 };
    }
    case "sway":
      return { sx: 1, sy: 1, dy: 0, rot: 0.1 * Math.sin(t * 1.4) };
    case "bob": {
      const s = 1 + 0.06 * Math.sin(t * 9);
      return { sx: 1 / s, sy: s, dy: -1.5 * Math.abs(Math.sin(t * 4.5)), rot: 0 };
    }
    case "shake":
      return { sx: 1, sy: 1, dy: 0, rot: 0.05 * Math.sin(t * 40) * (0.5 + 0.5 * Math.sin(t * 2.4)) };
  }
}

interface MorphFrame {
  bodies: string[];
  shine: string;
  face: string;
  grad: number;
}

/** One frame of the liquid: the blobs' paths, the highlight, where the face goes. */
function morphFrame(anatomy: Anatomy, expr: Expression, t: number, wave: Wave): MorphFrame {
  const blobs = blobsOf(anatomy);
  const sq = squashAt(expr.motion, t);
  const base: Pt = anatomy.floats ? [60, 96] : [60, 110];
  const cr = Math.cos(sq.rot);
  const sr = Math.sin(sq.rot);
  const place = ([x, y]: Pt): Pt => {
    const lx = (x - base[0]) * sq.sx;
    const ly = (y - base[1]) * sq.sy;
    return [base[0] + lx * cr - ly * sr, base[1] + lx * sr + ly * cr + sq.dy];
  };
  const ts = t * wave.speed;
  const bodies = blobs.map((b, k) => {
    const pts: Pt[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const w =
        wave.amp *
          (0.6 * Math.sin(3 * a + 1.3 * ts + k) +
            0.4 * Math.sin(5 * a - 1.7 * ts + 1) +
            0.3 * Math.sin(2 * a + 0.7 * ts + 2)) +
        wave.spike * Math.max(0, Math.sin(11 * a + 9 * t)) ** 3;
      const r = b.r(a, t) + w;
      pts.push(place([b.c[0] + Math.cos(a) * r, b.c[1] + Math.sin(a) * r]));
    }
    return smoothClosedPath(pts);
  });
  const head = blobs[blobs.length - 1] as Blob;
  const shinePts: Pt[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = head.r(a, t) * 0.2 + 0.6 * Math.sin(3 * a + 2 * ts);
    shinePts.push(place([head.c[0] - 13 + Math.cos(a) * r * 1.1, head.c[1] - 17 + Math.sin(a) * r * 0.62]));
  }
  const drift: Pt = [1.6 * Math.sin(t * 0.9) * wave.amp * 0.5, 1.2 * Math.sin(t * 1.3 + 1) * wave.amp * 0.5];
  const [fx, fy] = place([anatomy.head.cx + drift[0], anatomy.head.cy + drift[1]]);
  return {
    bodies,
    shine: smoothClosedPath(shinePts),
    face: `translate(${f1(fx)} ${f1(fy)}) rotate(${f1((sq.rot * 180) / Math.PI)}) scale(${sq.sx.toFixed(3)} ${sq.sy.toFixed(3)}) translate(${f1(-anatomy.head.cx)} ${f1(-anatomy.head.cy)})`,
    grad: (t * 24) % 360,
  };
}

export function MorphDesign({ anatomy, expr, uid, animate, live, stillAt }: PersonaDesignProps) {
  const id = (n: string) => `${uid}-${n}`;
  const wave = React.useRef<Wave>(WAVES[expr.motion]);
  const first = morphFrame(anatomy, expr, animate ? stillAt : 0.6, wave.current);
  const bodyRefs = React.useRef<(SVGPathElement | null)[]>([]);
  const glowRefs = React.useRef<(SVGPathElement | null)[]>([]);
  const clipRef = React.useRef<SVGPathElement | null>(null);
  const shineRef = React.useRef<SVGPathElement | null>(null);
  const faceRef = React.useRef<SVGGElement | null>(null);
  const gradRef = React.useRef<SVGLinearGradientElement | null>(null);

  usePersonaFrame(
    animate && live,
    (t) => {
      const target = WAVES[expr.motion];
      const w = wave.current;
      const k = 0.06;
      wave.current = {
        amp: w.amp + (target.amp - w.amp) * k,
        spike: w.spike + (target.spike - w.spike) * k,
        speed: w.speed + (target.speed - w.speed) * k,
      };
      const f = morphFrame(anatomy, expr, t, wave.current);
      f.bodies.forEach((d, i) => {
        bodyRefs.current[i]?.setAttribute("d", d);
        glowRefs.current[i]?.setAttribute("d", d);
      });
      clipRef.current?.setAttribute("d", f.bodies.join(""));
      shineRef.current?.setAttribute("d", f.shine);
      faceRef.current?.setAttribute("transform", f.face);
      gradRef.current?.setAttribute("gradientTransform", `rotate(${f.grad.toFixed(1)} .5 .5)`);
    },
    40,
  );

  const eyes = anatomy.eyes.flatMap((e) => eyeMarks(e, expr.eyes));
  const mouth = mouthMarks(anatomy.mouth, expr.mouth);
  const sign = signParts(expr.sign, signAnchor(anatomy.head), [anatomy.mouth.cx, anatomy.mouth.cy]);
  const acc = anatomy.shapes.filter((s) => s.role === "acc");
  const glowEyes = anatomy.screen;
  const ink = glowEyes ? "var(--t-glow)" : "var(--t-ink)";

  return (
    <>
      <defs>
        <linearGradient
          ref={gradRef}
          id={id("liquid")}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
          gradientTransform={`rotate(${first.grad.toFixed(1)} .5 .5)`}
        >
          <stop offset="0" style={{ stopColor: "color-mix(in oklch, var(--pb) 62%, var(--cat-5, #e87ba4))" }} />
          <stop offset="0.5" style={{ stopColor: "var(--pb)" }} />
          <stop offset="1" style={{ stopColor: "color-mix(in oklch, var(--pb) 60%, var(--cat-1, #2a78d6))" }} />
        </linearGradient>
        <radialGradient id={id("shine")} cx="0.4" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("depth")} cx="0.65" cy="0.85" r="0.65">
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={id("glow")} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={id("soft")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <clipPath id={id("clip")}>
          <path ref={clipRef} d={first.bodies.join("")} />
        </clipPath>
      </defs>
      <ellipse
        cx={60}
        cy={113}
        rx={anatomy.floats ? 18 : 28}
        ry={3.4}
        fill="#000"
        opacity={0.16}
        filter={`url(#${id("soft")})`}
        className={anatomy.floats ? "pz-float-shadow" : undefined}
      />
      <g opacity={0.55} filter={`url(#${id("glow")})`}>
        {first.bodies.map((d, i) => (
          <path
            key={i}
            ref={(el) => {
              glowRefs.current[i] = el;
            }}
            d={d}
            data-tone
            style={{ fill: "var(--pb)" }}
          />
        ))}
      </g>
      {first.bodies.map((d, i) => (
        <path
          key={i}
          ref={(el) => {
            bodyRefs.current[i] = el;
          }}
          d={d}
          fill={`url(#${id("liquid")})`}
        />
      ))}
      <g clipPath={`url(#${id("clip")})`}>
        <rect x="0" y="0" width="120" height="120" fill={`url(#${id("depth")})`} />
      </g>
      <path ref={shineRef} d={first.shine} fill={`url(#${id("shine")})`} opacity={0.75} />
      <g ref={faceRef} transform={first.face} data-part="face">
        {acc.map((s) => {
          const line = s.kind === "line" || s.kind === "arc";
          return (
            <path
              key={s.id}
              d={shapePath(s)}
              fill={line ? "none" : `url(#${id("liquid")})`}
              style={line ? { stroke: "var(--pb)" } : undefined}
              strokeWidth={"w" in s ? s.w * 1.3 : undefined}
              strokeLinecap="round"
            />
          );
        })}
        {glowEyes ? (
          <rect
            x={anatomy.head.cx - 22}
            y={anatomy.eyes[0] ? anatomy.eyes[0].cy - 10 : anatomy.head.cy - 12}
            width={44}
            height={22}
            rx={11}
            style={{ fill: "var(--t-screen)" }}
            opacity={0.88}
          />
        ) : null}
        <g className={expr.blink ? "pz-blink" : undefined}>
          {eyes.map((m, i) => (
            <g key={i} className="pz-eye">
              {m.mode === "stroke" ? (
                <path d={m.d} fill="none" style={{ stroke: ink }} strokeWidth={m.w * 1.2} strokeLinecap="round" />
              ) : (
                <>
                  <path d={m.d} style={{ fill: ink }} />
                  {glowEyes ? null : (
                    <>
                      <ellipse
                        cx={m.cx - m.rx * 0.25}
                        cy={m.cy - m.ry * 0.35}
                        rx={m.rx * 0.42}
                        ry={m.ry * 0.3}
                        fill="#fff"
                        opacity={0.9}
                      />
                      <circle
                        cx={m.cx + m.rx * 0.35}
                        cy={m.cy + m.ry * 0.4}
                        r={Math.min(m.rx, m.ry) * 0.16}
                        fill="#fff"
                        opacity={0.6}
                      />
                    </>
                  )}
                </>
              )}
            </g>
          ))}
        </g>
        {mouth.map((m, i) => (
          <g key={i} className={expr.mouth === "chew" ? "pz-chew" : undefined}>
            {m.mode === "stroke" ? (
              <path
                d={m.d}
                fill="none"
                style={{ stroke: ink }}
                strokeWidth={m.w * 1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <path d={m.d} style={{ fill: ink }} />
            )}
          </g>
        ))}
      </g>
      <g className="pz-sign" data-part="sign">
        {sign.map((p) => (
          <g key={p.shape.id} data-anim={p.anim} style={{ animationDelay: `${p.delay}s` }}>
            {p.shape.kind === "line" || p.shape.kind === "arc" ? (
              <path
                d={shapePath(p.shape)}
                fill="none"
                style={{ stroke: `var(--t-${p.shape.tone})` }}
                strokeWidth={"w" in p.shape ? p.shape.w * 1.2 : 1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <path d={shapePath(p.shape)} style={{ fill: `var(--t-${p.shape.tone})` }} />
            )}
          </g>
        ))}
      </g>
    </>
  );
}
