// Line: an illustrator's ink drawing that draws itself, printed like a two-colour riso zine. Every
// contour is a hand-drawn stroke (points displaced from `seed`, loops that overshoot where they
// close, corners that cross), heavier on the silhouette and on the shaded side, over a loose pencil
// pass. The persona's colour is a flat spot printed off register with a halftone on the shaded
// side; the second colour is a second ink, off register the other way. Dark tones are solid ink
// with a paper highlight or cross-hatched, translucent shapes are dotted or dashed marks, and the
// floor is a scribble. While animated the main contours boil between two drawings.

import type * as React from "react";
import type { Anatomy, Shape, ShapeRole, Tone } from "./anatomy";

import {
  centroid,
  densify,
  ellipsePoints,
  f1,
  type Pt,
  personaRng,
  polyPath,
  roundedPolyPath,
  roundRectPoints,
  shapeBox,
  shapeOutline,
  shapePath,
  smoothClosedPath,
  smoothOpenPath,
} from "./geometry";
import { eyeMarks } from "./face";
import { type PersonaDesignProps, PersonaScene } from "./scene";

const INK = "color-mix(in oklab, var(--foreground) 92%, var(--pb))";
const PENCIL = "color-mix(in oklab, var(--foreground) 34%, transparent)";
/** The sheet the drawing is on: each part hides what is behind it. */
const PAPER = "color-mix(in oklab, var(--background) 95%, var(--pb))";
/** The persona's ink, kept light enough for the black line to read on it (a black accent prints grey). */
const SPOT = "oklch(from var(--pb) clamp(0.62, l, 0.84) c h)";
const SPOT_LIGHT = "oklch(from var(--pb) 0.9 calc(c * 0.5) h)";
const SHADE = "oklch(from var(--pb) calc(clamp(0.62, l, 0.84) - 0.2) calc(c * 1.05) h)";
const NIGHT = "var(--t-screen)";
const GLOW = "var(--persona-glow)";

/** The two plates, each slightly off register its own way. */
const PLATE_MAIN = "translate(1.5 1.2)";
const PLATE_SECOND = "translate(-1.3 1.2)";

interface Print {
  fill: string;
  plate?: string;
  /** Solid ink: no register shift, a paper highlight. */
  solid?: boolean;
  hatched?: boolean;
}

function printOf(tone: Tone): Print | null {
  switch (tone) {
    case "white":
    case "paper":
    case "fg":
      return null;
    case "base":
      return { fill: SPOT, plate: PLATE_MAIN };
    case "dark":
      return { fill: SPOT, plate: PLATE_MAIN, hatched: true };
    case "light":
      return { fill: SPOT_LIGHT, plate: PLATE_MAIN };
    case "glow":
      return { fill: "var(--t-glow)", plate: PLATE_MAIN };
    case "screen":
    case "deep":
      return { fill: NIGHT, solid: true };
    case "ink":
      return { fill: "var(--t-ink)", solid: true };
    case "second-dark":
      return { fill: "var(--t-second)", plate: PLATE_SECOND, hatched: true };
    case "metal-dark":
      return { fill: "var(--t-metal)", plate: PLATE_SECOND, hatched: true };
    default:
      return { fill: `var(--t-${tone})`, plate: PLATE_SECOND };
  }
}

/** When a role is drawn: the silhouette, then what hangs on it, then the details. */
const TIER: Partial<Record<ShapeRole, number>> = {
  body: 0,
  head: 0,
  limb: 1,
  ear: 1,
  hat: 1,
  hair: 1,
  back: 1,
  wear: 1,
  item: 1,
  orbit: 1,
};
const TIER_START = [0, 0.12, 0.36];
const TIER_SPAN = [0.08, 0.26, 0.3];
const FACE_AT = 0.5;
const SIGN_AT = 0.68;

function revealDelays(shapes: readonly Shape[]): Map<string, number> {
  const tiers: Shape[][] = [[], [], []];
  for (const s of shapes) tiers[TIER[s.role] ?? 2]?.push(s);
  const out = new Map<string, number>();
  tiers.forEach((list, t) => {
    list.forEach((s, i) => {
      out.set(s.id, (TIER_START[t] ?? 0) + (i / Math.max(1, list.length)) * (TIER_SPAN[t] ?? 0));
    });
  });
  return out;
}

/** Points pushed along their normal by two slow waves: the hand's wobble. */
function wobble(pts: readonly Pt[], rng: () => number, amp: number, closed: boolean): Pt[] {
  const n = pts.length;
  const p1 = rng() * 6.28;
  const p2 = rng() * 6.28;
  const k1 = 2 + Math.floor(rng() * 2);
  const k2 = 5 + Math.floor(rng() * 3);
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]) as Pt;
  return pts.map(([x, y], i) => {
    const a = at(i - 1);
    const b = at(i + 1);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = (i / n) * 6.28;
    const o = amp * (Math.sin(t * k1 + p1) * 0.65 + Math.sin(t * k2 + p2) * 0.35);
    return [x - ((b[1] - a[1]) / len) * o, y + ((b[0] - a[0]) / len) * o] as const;
  });
}

const jitter = (pts: readonly Pt[], rng: () => number, amp: number): Pt[] =>
  pts.map(([x, y]) => [x + (rng() - 0.5) * amp, y + (rng() - 0.5) * amp] as const);

/** Straight edges drawn one by one, each running a little past its corners. */
function crossedEdges(pts: readonly Pt[]): string {
  let d = "";
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] as Pt;
    const b = pts[(i + 1) % pts.length] as Pt;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const e = Math.max(0, Math.min(1.5, (len - 5) * 0.12)) / len;
    const dx = (b[0] - a[0]) * e;
    const dy = (b[1] - a[1]) * e;
    d += `M${f1(a[0] - dx)} ${f1(a[1] - dy)}L${f1(b[0] + dx)} ${f1(b[1] + dy)}`;
  }
  return d;
}

/** The hand-drawn contour of a shape (the centre line of a stroke). */
function contour(s: Shape, rng: () => number, amp: number, size: number): string {
  if (s.kind === "line" || s.kind === "arc") {
    if (s.kind === "line" && s.pts.length === 2) {
      const [a, b] = s.pts as [Pt, Pt];
      const mid = (k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      return smoothOpenPath(wobble([a, mid(0.33), mid(0.66), b], rng, amp * 0.7, false));
    }
    return smoothOpenPath(wobble(s.kind === "arc" ? shapeOutline(s) : s.pts, rng, amp, false));
  }
  if (s.kind === "poly" && !s.smooth) {
    const pts = jitter(s.pts, rng, amp);
    return s.r <= 1.2 ? crossedEdges(pts) : roundedPolyPath(pts, s.r);
  }
  if (s.kind === "rect" && s.r <= 1.2) {
    const { cx, cy, w, h } = s;
    return crossedEdges(
      jitter(
        [
          [cx - w / 2, cy - h / 2],
          [cx + w / 2, cy - h / 2],
          [cx + w / 2, cy + h / 2],
          [cx - w / 2, cy + h / 2],
        ],
        rng,
        amp,
      ),
    );
  }
  const pts =
    s.kind === "ellipse"
      ? ellipsePoints(s.cx, s.cy, s.rx, s.ry, Math.max(8, Math.min(16, Math.round((s.rx + s.ry) * 0.4))), s.rot ?? 0)
      : s.kind === "rect"
        ? densify(roundRectPoints(s.cx, s.cy, s.w, s.h, s.r, 2), 12)
        : s.pts;
  // The pen lands somewhere else on each loop.
  const from = Math.floor(rng() * pts.length);
  const w = wobble([...pts.slice(from), ...pts.slice(0, from)], rng, amp, true);
  if (size < 9) return smoothClosedPath(w);
  // The loop does not close on itself: it runs past its start.
  const [a, b] = [w[0] as Pt, w[1] as Pt];
  const k = Math.min(1, size * 0.03);
  const end: Pt = [a[0] + 0.7 * k, a[1] - 0.6 * k];
  return smoothOpenPath([...w, end, [end[0] + (b[0] - a[0]) * 0.45, end[1] + (b[1] - a[1]) * 0.45]]);
}

/** The run of outline points facing the light (`dir` -1) or away from it (1), and the shape's centre. */
function side(s: Shape, dir: 1 | -1, reach: number): { run: Pt[]; c: Pt } {
  const pts = densify(shapeOutline(s, 0.5), 6);
  const c = centroid(pts);
  const score = pts.map(([x, y]) => ((x - c[0]) * 0.62 + (y - c[1]) * 0.78) * dir);
  let peak = 0;
  for (let i = 1; i < score.length; i++) if ((score[i] ?? 0) > (score[peak] ?? 0)) peak = i;
  const min = (score[peak] ?? 0) * reach;
  const n = pts.length;
  let from = peak;
  let to = peak;
  while (to - from < n - 2 && (score[(from - 1 + n) % n] ?? 0) > min) from--;
  while (to - from < n - 2 && (score[(to + 1) % n] ?? 0) > min) to++;
  const run: Pt[] = [];
  for (let i = from; i <= to; i++) run.push(pts[(i + n) % n] as Pt);
  return { run, c };
}

/** A crescent along the shaded side, for the halftone. */
function crescent(s: Shape): string {
  const { run, c } = side(s, 1, 0.05);
  if (run.length < 4) return "";
  const inner = run.map(([x, y], i): Pt => {
    const k = 0.34 * Math.sin((Math.PI * i) / (run.length - 1));
    return [x + (c[0] - x) * k, y + (c[1] - y) * k];
  });
  return polyPath([...run, ...inner.reverse()]);
}

/** A line inside the lit edge: the highlight left in a solid black. */
function highlight(s: Shape): string {
  const { run, c } = side(s, -1, 0.62);
  if (run.length < 3) return "";
  return smoothOpenPath(
    run.map(([x, y]): Pt => {
      const len = Math.hypot(c[0] - x, c[1] - y) || 1;
      return [x + ((c[0] - x) / len) * 2.6, y + ((c[1] - y) / len) * 2.6];
    }),
  );
}

/** Under the drawing, in pencil: the mass as a loose oval, its axis and the line of the eyes. */
function construction(anatomy: Anatomy, rng: () => number): string {
  const { cx, cy, rx, ry } = anatomy.head;
  const oval = wobble(ellipsePoints(cx, cy, rx * 1.05, ry * 1.04, 10, 0.5), rng, 1.3, true);
  const ey = anatomy.eyes[0]?.cy ?? cy;
  return (
    smoothOpenPath([...oval, oval[0] as Pt, oval[1] as Pt]) +
    `M${f1(cx + 0.8)} ${f1(cy - ry - 7)}Q${f1(cx - 1.6)} ${f1(cy)} ${f1(cx + 0.4)} ${f1(cy + ry + 5)}` +
    `M${f1(cx - rx - 5)} ${f1(ey - 0.5)}Q${f1(cx)} ${f1(ey + 4)} ${f1(cx + rx + 5)} ${f1(ey - 1)}`
  );
}

/** The floor: a cast shadow hatched in pencil, each stroke its own length. */
const SCRIBBLE = (() => {
  const rng = personaRng(3);
  let d = "";
  for (let x = 38; x <= 84; x += 2.3) {
    const h = 2.6 * Math.sqrt(Math.max(0.04, 1 - ((x - 61) / 24) ** 2)) * (0.7 + rng() * 0.5);
    d += `M${f1(x + 1.7)} ${f1(113.2 - h)}L${f1(x - 1.7 + rng())} ${f1(113.6 + h)}`;
  }
  return d;
})();

const delay = (s: number) => ({ "--i": `${s.toFixed(2)}s` }) as React.CSSProperties;
/** A dashed or dotted mark; the dashes go through a variable so that they hold without motion (see the stylesheet). */
const dash = (pattern: string, colour: string, width: number): React.SVGProps<SVGPathElement> => ({
  className: "pz-line-fill pz-line-dash",
  fill: "none",
  strokeWidth: width,
  strokeLinecap: "round",
  style: { stroke: colour, "--pz-line-dash": pattern } as React.CSSProperties,
});

export function LineDesign({ anatomy, expr, uid, seed, animate }: PersonaDesignProps) {
  const id = (n: string) => `${uid}-${n}`;
  const delays = revealDelays(anatomy.shapes);
  const body = anatomy.shapes.find((s) => s.id === "body");
  /** The body is a solid black: what is drawn on it is drawn in light. */
  const night = body ? Boolean(printOf(body.tone)?.solid) : false;
  const airy = anatomy.kind === "spirit";
  const rngOf = (index: number, variant = 0) => personaRng(seed + index * 1.37 + variant * 7.7 + 0.11);

  const stroke = (d: string, width: number, at: number, colour = INK, key?: string, className = "pz-draw") => (
    <path
      key={key}
      d={d}
      fill="none"
      strokeWidth={f1(width)}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      className={className}
      style={{ stroke: colour, ...delay(at) }}
    />
  );
  /** A printed area or a light mark: it fades in once its outline is there. */
  const wash = (d: string, props: React.SVGProps<SVGPathElement>, at: number) => (
    <path d={d} className="pz-line-fill" {...props} style={{ ...props.style, ...delay(at) }} />
  );

  const faceInk = anatomy.screen ? GLOW : INK;
  const eyes = anatomy.eyes.flatMap((e) => eyeMarks(e, expr.eyes));
  /** Inked eyes that have no glint of their own get a speck of paper. */
  const specks = anatomy.screen || eyes.some((m) => m.tone) ? [] : eyes.filter((m) => m.mode === "fill" && m.rx >= 2.4);
  const markInk = (tone: Tone | undefined) =>
    tone === "white" ? (anatomy.screen ? NIGHT : PAPER) : tone ? `var(--t-${tone})` : faceInk;

  const paintShape = (s: Shape, index: number): React.ReactNode => {
    const box = shapeBox(s);
    const size = Math.max(box[2] - box[0], box[3] - box[1]);
    const at = delays.get(s.id) ?? SIGN_AT + index * 0.05;
    const print = printOf(s.tone);
    const onNight = night && s.clip === "body";
    const ink = onNight ? "var(--t-glow)" : INK;
    const amp = Math.min(0.95, 0.22 + size * 0.02);
    const open = s.kind === "line" || s.kind === "arc";
    const faint = (s.opacity !== undefined && s.opacity < 0.8) || (open && s.role === "fx");
    const colour = print?.fill ?? (onNight || s.role === "fx" ? "var(--t-white)" : PENCIL);

    // Cheeks are three strokes of the pink pencil.
    if (s.id.startsWith("blush")) {
      const [x0, y0, x1, y1] = box;
      const d = [0.2, 0.5, 0.8]
        .map((k) => {
          const x = x0 + (x1 - x0) * k;
          return `M${f1(x + 1.1)} ${f1(y0 + (y1 - y0) * 0.15)}L${f1(x - 1.1)} ${f1(y1 - (y1 - y0) * 0.15)}`;
        })
        .join("");
      return stroke(d, 1, at, "var(--t-pink)");
    }

    if (faint) {
      const d = open ? contour(s, rngOf(index), amp, size) : shapePath(s);
      if (open) return wash(d, dash("2.4 2.8", colour, Math.max(0.9, s.w)), at);
      if (s.tone === "white" && (s.opacity ?? 0) >= 0.5) return wash(d, { style: { fill: PAPER } }, at);
      if (size < 9) return wash(d, { style: { fill: colour }, opacity: 0.8 }, at);
      // Dust: two rings of dots, the outer one sparser.
      const cx = (box[0] + box[2]) / 2;
      const cy = (box[1] + box[3]) / 2;
      return (
        <>
          {wash(d, dash("0.01 2.9", colour, 1.25), at)}
          {wash(
            d,
            {
              ...dash("0.01 4.3", colour, 0.9),
              transform: `translate(${f1(cx)} ${f1(cy)}) scale(${s.role === "fx" ? 1.07 : 0.86}) translate(${f1(-cx)} ${f1(-cy)})`,
            },
            at + 0.08,
          )}
        </>
      );
    }

    if (open) {
      const d = contour(s, rngOf(index), amp, size);
      if (s.tone === "white" || s.tone === "paper")
        return (
          <>
            {stroke(d, s.w + 0.6, at, PAPER)}
            {stroke(d, 0.55, at, PENCIL)}
          </>
        );
      if (!print || print.solid || s.role === "sign")
        return stroke(d, Math.max(s.role === "sign" ? 1.5 : 1.2, s.w), at, ink);
      if (s.w < 1.9)
        return (
          <>
            {wash(
              d,
              {
                fill: "none",
                strokeWidth: f1(s.w + 1.5),
                strokeLinecap: "round",
                strokeLinejoin: "round",
                transform: print.plate,
                style: { stroke: print.fill },
              },
              at,
            )}
            {stroke(d, Math.max(0.9, Math.min(1.5, s.w * 0.62)), at, ink)}
          </>
        );
      // A thick stroke is a tube: its two edges in ink, the colour printed inside.
      const core = Math.max(0.9, s.w - 1.2);
      return (
        <>
          {stroke(d, s.w + 1, at, ink)}
          {stroke(d, core, at, PAPER)}
          {wash(
            d,
            {
              fill: "none",
              strokeWidth: f1(core),
              strokeLinecap: "round",
              strokeLinejoin: "round",
              transform: "translate(0.5 0.4)",
              style: { stroke: print.fill },
            },
            at,
          )}
        </>
      );
    }

    const d = shapePath(s);
    // Stars on a night sky are left white, without a contour.
    if (onNight && s.role === "fx") return wash(d, { style: { fill: print?.fill ?? "var(--t-white)" } }, at);
    if (size < 3.4)
      return wash(
        d,
        {
          strokeWidth: 0.7,
          style: {
            fill: print?.fill ?? (s.tone === "white" ? "var(--t-white)" : PAPER),
            stroke: onNight || print?.solid ? undefined : INK,
          },
        },
        at,
      );

    const silhouette = s.role === "body" || s.role === "head";
    const width = silhouette ? 1.85 : s.role === "sign" ? 1.3 : size >= 14 ? 1.65 : size >= 7 ? 1.3 : 1;
    const dashed = airy && s.role === "body";
    /** Neither printed pattern, doodle nor effect: it has a volume, hence a shaded side. */
    const plain = s.role !== "pattern" && s.role !== "sign" && s.role !== "fx";
    const boil = animate && !dashed && size >= 11 && (TIER[s.role] ?? 2) < 2;
    const line = contour(s, rngOf(index), amp, size);
    const shade = print && !print.solid && size >= 10 && plain ? crescent(s) : "";
    return (
      <>
        {s.role === "pattern" ? null : wash(d, { style: { fill: PAPER } }, at)}
        {print
          ? wash(
              d,
              {
                "data-tone": true,
                transform: print.plate,
                opacity: s.role === "pattern" ? 0.88 : undefined,
                style: { fill: print.fill },
              } as React.SVGProps<SVGPathElement>,
              at,
            )
          : null}
        {print?.hatched ? wash(d, { fill: `url(#${id("hatch")})` }, at + 0.06) : null}
        {shade ? wash(shade, { fill: `url(#${id("dots")})` }, at + 0.1) : null}
        {print?.solid && size >= 10 ? stroke(highlight(s), 0.9, at + 0.15, PAPER) : null}
        {size >= 22 && !print?.solid
          ? stroke(contour(s, rngOf(index, 2), amp * 1.7, size), 0.5, Math.max(0, at - 0.1), PENCIL)
          : null}
        {dashed ? (
          wash(line, dash("5.5 3.4", ink, 1.7), at)
        ) : boil ? (
          <>
            <g className="pz-line-a">{stroke(line, width, at, ink)}</g>
            <g className="pz-line-b">{stroke(contour(s, rngOf(index, 1), amp, size), width, at, ink)}</g>
          </>
        ) : (
          stroke(line, width, at, ink)
        )}
        {size >= 12 && !print?.solid && !dashed && plain
          ? stroke(smoothOpenPath(side(s, 1, 0.5).run), width + 0.75, at + 0.12, ink)
          : null}
      </>
    );
  };

  return (
    <>
      <defs>
        <pattern id={id("hatch")} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)">
          <path d="M0 1.2H2.4" fill="none" strokeWidth="0.48" style={{ stroke: INK }} />
        </pattern>
        <pattern id={id("dots")} width="2.5" height="2.5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <circle cx="1.25" cy="1.25" r="0.68" style={{ fill: SHADE }} />
        </pattern>
      </defs>
      {stroke(construction(anatomy, rngOf(-1)), 0.5, 0, PENCIL)}
      <PersonaScene
        anatomy={anatomy}
        expr={expr}
        painters={{
          shadow: () => stroke(SCRIBBLE, 0.7, 0.3, PENCIL),
          shape: paintShape,
          eye: (m, i) =>
            m.mode === "stroke"
              ? stroke(m.d, 1.8, FACE_AT + i * 0.02, markInk(m.tone))
              : wash(m.d, { style: { fill: markInk(m.tone) } }, FACE_AT - 0.2 + i * 0.02),
          mouth: (m, i) =>
            m.mode === "stroke" || !m.tone
              ? stroke(m.d, 1.6, FACE_AT + 0.08 + i * 0.02, markInk(m.tone))
              : wash(m.d, { style: { fill: markInk(m.tone) } }, FACE_AT - 0.1),
          faceExtra: () =>
            specks.map((m) => (
              <circle
                key={m.cx}
                cx={f1(m.cx - m.rx * 0.28)}
                cy={f1(m.cy - m.ry * 0.36)}
                r={f1(Math.min(m.rx, m.ry) * 0.27)}
                className="pz-line-fill"
                style={{ fill: PAPER, ...delay(FACE_AT) }}
              />
            )),
        }}
      />
    </>
  );
}
