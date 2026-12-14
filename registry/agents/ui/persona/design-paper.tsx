// Paper: a cut-paper puppet. Each part is a piece of card stock cut by hand (round pieces stay
// round, corners wander a little, the piece is slightly turned), with a pale cut edge on the lit
// side and a shadow that grows with how far forward the piece sits. Translucent parts are vellum,
// lines are paper strips or string, what glows is a hole cut in dark card with light behind, the
// arms are pinned with brass brads, and one filter grains the whole puppet like card stock.
import type { Anatomy, Shape, ShapeRole } from "./anatomy";
import { f1, type Pt, personaRng, roundedPolyPath, shapeBox, shapePath, smoothClosedPath } from "./geometry";
import { type PersonaDesignProps, PersonaScene, personaTone } from "./scene";

/** How far a piece sits above the one below, by role: its shadow follows. */
const LIFT: Record<ShapeRole, number> = {
  back: 0.8,
  body: 1.25,
  head: 1.25,
  limb: 0.95,
  ear: 0.8,
  hair: 0.55,
  pattern: 0.3,
  detail: 0.4,
  wear: 0.75,
  acc: 0.75,
  orbit: 1,
  hat: 1.15,
  item: 1.25,
  fx: 0.5,
  sign: 0.6,
};

const hash = (id: string) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return h;
};

const at = (dx: number, dy: number) => `translate(${f1(dx)} ${f1(dy)})`;

/** A hand-cut piece: its outline, how much it is turned, its centre and a shade of its own. */
function cut(shape: Shape, seed: number) {
  const rng = personaRng(seed + hash(shape.id));
  const [x0, y0, x1, y1] = shapeBox(shape);
  const size = Math.min(x1 - x0, y1 - y0);
  const c: Pt = [(x0 + x1) / 2, (y0 + y1) / 2];
  let d = shapePath(shape);
  if (shape.kind === "poly") {
    // Scissors wander with the size of the piece: a coin stays a coin.
    const amp = Math.min(shape.smooth ? 0.2 : 0.55, size * 0.03);
    const pts = shape.pts.map(([x, y]) => [x + (rng() - 0.5) * 2 * amp, y + (rng() - 0.5) * 2 * amp] as Pt);
    d = shape.smooth ? smoothClosedPath(pts) : roundedPolyPath(pts, shape.r);
  }
  const loose = !shape.clip && !shape.group && shape.role !== "body" && shape.role !== "sign";
  const turn = loose ? (rng() - 0.5) * Math.min(5, 60 / Math.max(6, size)) : (rng() - 0.5) * 0.8;
  const shade = Math.round(rng() * 7);
  return { d, c, size, turn, shade, lighter: rng() > 0.5 };
}

/** Light through a hole cut in dark card: the hole's lip, a bloom, the light. */
function lit(d: string, ink: string, stroke?: number) {
  const line = stroke
    ? ({ fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const)
    : ({ strokeLinejoin: "round" } as const);
  return (
    <>
      <path
        d={d}
        {...line}
        stroke="#000"
        strokeOpacity={0.55}
        strokeWidth={(stroke ?? 0) + 0.7}
        transform={at(-0.3, -0.4)}
      />
      <path d={d} {...line} style={{ stroke: ink }} strokeOpacity={0.28} strokeWidth={(stroke ?? 0) + 2.2} />
      <path d={d} {...line} style={stroke ? { stroke: ink } : { fill: ink }} strokeWidth={stroke} />
    </>
  );
}

function floorShadow(anatomy: Anatomy) {
  const rx = anatomy.floats ? 19 : 29;
  return (
    <>
      <ellipse cx={60.6} cy={112.6} rx={rx} ry={3.5} fill="#000" fillOpacity={0.1} />
      <ellipse cx={60} cy={112.3} rx={rx * 0.74} ry={2.3} fill="#000" fillOpacity={0.13} />
    </>
  );
}

export function PaperDesign({ anatomy, expr, uid, seed }: PersonaDesignProps) {
  const id = (n: string) => `${uid}-${n}`;
  const glowing = (s: Shape) => anatomy.kind === "entity" && s.role === "fx" && s.clip === "body";

  const strip = (s: Shape & { kind: "line" | "arc" }, lift: number) => {
    const d = shapePath(s);
    const tone = personaTone(s.tone);
    const line = { d, fill: "none", strokeWidth: s.w, strokeLinecap: "round", strokeLinejoin: "round" } as const;
    if (s.opacity !== undefined && s.opacity < 1) return <path {...line} data-tone style={{ stroke: tone }} />;
    const string = s.w < 1.5;
    return (
      <>
        <path {...line} stroke="#000" strokeOpacity={0.26} transform={at(0.5 * lift, 0.9 * lift)} />
        {string ? null : (
          <path
            {...line}
            data-tone
            style={{ stroke: `color-mix(in oklab, ${tone} 50%, white)` }}
            transform={at(-0.25, -0.3)}
          />
        )}
        <path {...line} data-tone style={{ stroke: tone }} />
      </>
    );
  };

  const paper = (s: Shape, index: number) => {
    const front = s.role !== "sign" && index >= anatomy.faceAt;
    const lift = LIFT[s.role] + (front ? 0.35 : 0);
    if (s.kind === "line" || s.kind === "arc") return strip(s, lift);
    const { d, c, size, turn, shade, lighter } = cut(s, seed);
    const tone = personaTone(s.tone);
    const turned = `rotate(${turn.toFixed(2)} ${f1(c[0])} ${f1(c[1])})`;
    if (glowing(s)) return <g transform={turned}>{lit(d, tone)}</g>;
    // Vellum: tracing paper lets what is behind show and casts next to no shadow.
    if (s.opacity !== undefined && s.opacity < 1)
      return (
        <path
          d={d}
          data-tone
          transform={turned}
          style={{ fill: tone, stroke: `color-mix(in oklab, ${tone} 35%, white)` }}
          strokeWidth={s.clip ? 0 : 0.5}
          strokeOpacity={0.8}
        />
      );
    const vellum = anatomy.kind === "spirit" && s.role === "body";
    const k = Math.min(1, 0.35 + size / 14) * lift;
    const face = `color-mix(in oklab, ${tone} ${100 - shade}%, ${lighter ? "white" : "black"})`;
    return (
      <g transform={turned}>
        {k > 0.9 && !vellum ? <path d={d} fill="#000" fillOpacity={0.09} transform={at(1.1 * k, 2 * k)} /> : null}
        <path d={d} fill="#000" fillOpacity={vellum ? 0.14 : 0.27} transform={at(0.5 * k, 0.9 * k)} />
        <path d={d} data-tone style={{ fill: `color-mix(in oklab, ${tone} 42%, white)` }} transform={at(-0.3, -0.35)} />
        <path d={d} data-tone style={{ fill: face }} fillOpacity={vellum ? 0.86 : undefined} />
        {s.id === "body" ? (
          <>
            <clipPath id={id("fold")}>
              <path d={d} />
            </clipPath>
            <g clipPath={`url(#${id("fold")})`}>
              <path d={`M${f1(c[0] + 0.3)} 0V120H120V0Z`} fill="#000" fillOpacity={0.075} />
              <path d={`M${f1(c[0])} 0V120`} stroke="#fff" strokeOpacity={0.22} strokeWidth={0.45} />
            </g>
          </>
        ) : null}
        {s.id === "screen" ? (
          <>
            <clipPath id={id("gloss")}>
              <path d={d} />
            </clipPath>
            <g clipPath={`url(#${id("gloss")})`} fill="#fff">
              <path d={`M${f1(c[0] - 26)} ${f1(c[1] + 22)}l30 -48h9l-30 48Z`} fillOpacity={0.07} />
              <path d={`M${f1(c[0] - 12)} ${f1(c[1] + 22)}l30 -48h3.5l-30 48Z`} fillOpacity={0.05} />
            </g>
          </>
        ) : null}
      </g>
    );
  };

  /** A piece, and the brass brad that pins an arm at the shoulder. */
  const piece = (s: Shape, index: number) => {
    const node = paper(s, index);
    if ((s.id !== "arm-l" && s.id !== "arm-r") || !s.origin) return node;
    const [bx, by] = s.origin;
    return (
      <>
        {node}
        <circle cx={bx + 0.3} cy={by + 0.5} r={1.7} fill="#000" fillOpacity={0.3} />
        <circle cx={bx} cy={by} r={1.6} style={{ fill: "var(--t-gold)" }} />
        <circle cx={bx - 0.5} cy={by - 0.5} r={0.55} fill="#fff" fillOpacity={0.75} />
      </>
    );
  };

  const ink = (tone?: Shape["tone"]) => (tone ? personaTone(tone) : anatomy.screen ? "var(--t-glow)" : "var(--t-ink)");

  return (
    <>
      <defs>
        <filter id={id("grain")} filterUnits="userSpaceOnUse" x="-12" y="-12" width="144" height="144">
          <feTurbulence type="fractalNoise" baseFrequency="1.1 1.5" numOctaves="2" seed={seed % 97} result="noise" />
          <feDiffuseLighting in="noise" surfaceScale="0.36" diffuseConstant="1.06" lightingColor="#fff" result="tooth">
            <feDistantLight azimuth="235" elevation="62" />
          </feDiffuseLighting>
          <feBlend in="SourceGraphic" in2="tooth" mode="multiply" result="blend" />
          <feComposite in="blend" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <PersonaScene
        anatomy={anatomy}
        expr={expr}
        painters={{
          bodyProps: { filter: `url(#${id("grain")})` },
          shadow: () => floorShadow(anatomy),
          shape: piece,
          sign: (p, i) => piece(p.shape, i),
          eye: (m, i) => {
            if (anatomy.screen && !m.tone) return lit(m.d, ink(), m.mode === "stroke" ? m.w * 1.2 : undefined);
            if (m.mode === "stroke")
              return (
                <>
                  <path
                    d={m.d}
                    fill="none"
                    stroke="#000"
                    strokeOpacity={0.25}
                    strokeWidth={m.w * 1.2}
                    transform={at(0.4, 0.7)}
                  />
                  <path
                    d={m.d}
                    fill="none"
                    style={{ stroke: ink(m.tone) }}
                    strokeWidth={m.w * 1.2}
                    strokeLinejoin="miter"
                  />
                </>
              );
            if (m.tone) return <path d={m.d} style={{ fill: ink(m.tone) }} />;
            const rx = m.rx + 1.6;
            const ry = m.ry + 1.6;
            const disc = `M${f1(m.cx - rx)} ${f1(m.cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
            return (
              <>
                <path d={disc} fill="#000" fillOpacity={0.26} transform={at(0.4, 0.8)} />
                <path d={disc} style={{ fill: "var(--t-paper)" }} />
                <path d={m.d} fill="#000" fillOpacity={0.22} transform={at(0.7 - i * 0.8, 1.2)} />
                <path d={m.d} style={{ fill: ink() }} transform={at(0.4 - i * 0.8, 0.8)} />
              </>
            );
          },
          mouth: (m) => {
            if (anatomy.screen && !m.tone) return lit(m.d, ink(), m.mode === "stroke" ? m.w * 1.1 : undefined);
            return m.mode === "stroke" ? (
              <>
                <path
                  d={m.d}
                  fill="none"
                  stroke="#000"
                  strokeOpacity={0.22}
                  strokeWidth={m.w * 1.1}
                  strokeLinecap="round"
                  transform={at(0.3, 0.6)}
                />
                <path
                  d={m.d}
                  fill="none"
                  style={{ stroke: ink(m.tone) }}
                  strokeWidth={m.w * 1.1}
                  strokeLinecap="round"
                />
              </>
            ) : (
              <path d={m.d} style={{ fill: ink(m.tone) }} />
            );
          },
        }}
      />
    </>
  );
}
