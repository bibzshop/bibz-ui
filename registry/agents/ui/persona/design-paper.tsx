// Paper: a cut-paper puppet. Each part is a hand-cut piece (a jittered polygon, slightly turned),
// layered over the one below with a crisp offset shadow and a pale cut edge, arms pinned on with a
// brass brad and swinging, the whole thing grained like card stock and moving in stop motion.
import type { Shape } from "./anatomy";
import { centroid, densify, personaRng, polyPath, type Pt, shapeOutline, shapePath } from "./geometry";
import { type PersonaDesignProps, PersonaScene, personaTone } from "./scene";

/** A hand-cut outline: sampled, each point nudged, the piece turned a little. */
function cut(shape: Shape, seed: number): { d: string; turn: number; c: Pt } {
  const rng = personaRng(seed + shape.id.length * 31 + shape.id.charCodeAt(0));
  const pts = densify(shapeOutline(shape, 0.7), shape.role === "sign" ? 3 : 5.5).map(
    ([x, y]) => [x + (rng() - 0.5) * 0.9, y + (rng() - 0.5) * 0.9] as Pt,
  );
  const turn = shape.role === "sign" ? 0 : (rng() - 0.5) * 4;
  return { d: polyPath(pts), turn, c: centroid(pts) };
}

const SHADOW = { dx: 0.9, dy: 1.5 };

export function PaperDesign({ anatomy, expr, uid, seed }: PersonaDesignProps) {
  const id = (n: string) => `${uid}-${n}`;
  const piece = (s: Shape) => {
    const edge = `color-mix(in oklab, ${personaTone(s.tone)} 45%, white)`;
    if (s.kind === "line" || s.kind === "arc") {
      const d = shapePath(s);
      return (
        <>
          <path
            d={d}
            fill="none"
            stroke="#000"
            strokeOpacity={0.28}
            strokeWidth={s.w}
            transform={`translate(${SHADOW.dx} ${SHADOW.dy})`}
          />
          <path d={d} fill="none" data-tone style={{ stroke: personaTone(s.tone) }} strokeWidth={s.w} />
        </>
      );
    }
    const { d, turn, c } = cut(s, seed);
    const limb = s.role === "limb" && s.id.startsWith("arm");
    const body = (
      <g transform={`rotate(${turn.toFixed(2)} ${c[0].toFixed(1)} ${c[1].toFixed(1)})`}>
        <path d={d} fill="#000" fillOpacity={0.3} transform={`translate(${SHADOW.dx} ${SHADOW.dy})`} />
        <path d={d} data-tone style={{ fill: personaTone(s.tone), stroke: edge }} strokeWidth={0.7} />
      </g>
    );
    if (!limb) return body;
    const [cx, top] = [c[0], c[1] - (s.kind === "rect" ? s.h / 2 - 3 : 6)];
    return (
      <g className="pz-swing">
        {body}
        <circle
          cx={cx}
          cy={top}
          r={1.6}
          style={{ fill: "var(--t-gold)" }}
          stroke="#000"
          strokeOpacity={0.35}
          strokeWidth={0.4}
        />
      </g>
    );
  };
  return (
    <>
      <defs>
        <filter id={id("grain")} filterUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed % 97} result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" result="mono" />
          <feComponentTransfer in="mono" result="grain">
            <feFuncR type="linear" slope="0.32" intercept="0.76" />
            <feFuncG type="linear" slope="0.32" intercept="0.76" />
            <feFuncB type="linear" slope="0.32" intercept="0.76" />
            <feFuncA type="linear" slope="0" intercept="1" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="grain" mode="multiply" result="blend" />
          <feComposite in="blend" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <PersonaScene
        anatomy={anatomy}
        expr={expr}
        painters={{
          bodyProps: { filter: `url(#${id("grain")})` },
          shadow: () => {
            const pts: Pt[] = [];
            const rng = personaRng(seed + 7);
            const rx = anatomy.floats ? 19 : 29;
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * Math.PI * 2;
              pts.push([60 + Math.cos(a) * rx + (rng() - 0.5), 112.5 + Math.sin(a) * 3.4 + (rng() - 0.5) * 0.5]);
            }
            return <path d={polyPath(pts)} fill="#000" fillOpacity={0.16} />;
          },
          shape: (s) => piece(s),
          eye: (m, i) => {
            const ink = anatomy.screen ? "var(--t-glow)" : "var(--t-ink)";
            if (m.mode === "stroke")
              return (
                <>
                  <path
                    d={m.d}
                    fill="none"
                    stroke="#000"
                    strokeOpacity={0.25}
                    strokeWidth={m.w * 1.2}
                    transform="translate(.6 .9)"
                  />
                  <path d={m.d} fill="none" style={{ stroke: ink }} strokeWidth={m.w * 1.2} strokeLinejoin="miter" />
                </>
              );
            if (anatomy.screen) return <path d={m.d} style={{ fill: ink }} />;
            const white = { ...m, rx: m.rx + 1.6, ry: m.ry + 1.6 };
            const disc = cut(
              {
                id: `eye${i}`,
                kind: "ellipse",
                cx: white.cx,
                cy: white.cy,
                rx: white.rx,
                ry: white.ry,
                tone: "paper",
                role: "detail",
              },
              seed + i,
            );
            return (
              <>
                <path d={disc.d} fill="#000" fillOpacity={0.25} transform="translate(.6 .9)" />
                <path d={disc.d} style={{ fill: "var(--t-paper)" }} />
                <path
                  d={m.d}
                  style={{ fill: ink }}
                  transform={`translate(${(0.4 - i * 0.8).toFixed(1)} 0.8) scale(1)`}
                />
              </>
            );
          },
          mouth: (m) =>
            m.mode === "stroke" ? (
              <path
                d={m.d}
                fill="none"
                style={{ stroke: anatomy.screen ? "var(--t-glow)" : "var(--t-ink)" }}
                strokeWidth={m.w * 1.1}
              />
            ) : (
              <path d={m.d} style={{ fill: anatomy.screen ? "var(--t-glow)" : "var(--t-ink)" }} />
            ),
        }}
      />
    </>
  );
}
