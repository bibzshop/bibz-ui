// Clay: a soft, inflated toy. Every part is rounder and puffier than the shared anatomy, lit from
// the top left by its own radial gradient (a highlight, the colour, a dark rim), with a soft
// contact shadow under each piece, a blurred specular blob on the big parts, glossy bead eyes with
// catchlights, and blushing cheeks on living kinds.
import type { Shape } from "./anatomy";
import { shapeBox, shapePath } from "./geometry";
import { type PersonaDesignProps, PersonaScene, personaTone } from "./scene";

const TONES = [
  "base",
  "dark",
  "deep",
  "light",
  "paper",
  "screen",
  "glow",
  "gold",
  "leaf",
  "ink",
  "alert",
  "fg",
] as const;

/** Puffier: rounder corners, a little more volume. */
function inflate(s: Shape): Shape {
  switch (s.kind) {
    case "rect":
      return { ...s, w: s.w + 2, h: s.h + 2, r: Math.min(s.r * 1.45 + 2, Math.min(s.w, s.h) / 2 + 1) };
    case "ellipse":
      return { ...s, rx: s.rx + 0.8, ry: s.ry + 0.8 };
    case "poly":
      return { ...s, r: s.r * 1.9 + 1 };
    case "line":
    case "arc":
      return { ...s, w: s.w * 1.45 };
  }
}

export function ClayDesign({ anatomy, expr, uid }: PersonaDesignProps) {
  const id = (n: string) => `${uid}-${n}`;
  const living = anatomy.kind !== "robot" && anatomy.kind !== "orb";
  const shapes = anatomy.shapes.map(inflate);
  const big = new Set(["head", "body"]);
  return (
    <>
      <defs>
        {TONES.map((t) => (
          <radialGradient key={t} id={id(`g-${t}`)} cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" style={{ stopColor: `color-mix(in oklab, ${personaTone(t)} 58%, white)` }} />
            <stop offset="0.42" style={{ stopColor: personaTone(t) }} />
            <stop offset="1" style={{ stopColor: `color-mix(in oklab, ${personaTone(t)} 58%, black)` }} />
          </radialGradient>
        ))}
        <radialGradient id={id("bead")} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--t-ink) 60%, white)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--t-ink)" }} />
        </radialGradient>
        <filter id={id("soft")} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="1.8" stdDeviation="1.7" floodColor="#000" floodOpacity="0.24" />
        </filter>
        <filter id={id("blur")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        <filter id={id("glow")} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <PersonaScene
        anatomy={{ ...anatomy, shapes }}
        expr={expr}
        painters={{
          shadow: () => (
            <ellipse
              cx={anatomy.pivot[0]}
              cy={113}
              rx={anatomy.floats ? 20 : 30}
              ry={anatomy.floats ? 3.2 : 4.6}
              fill="#000"
              opacity={0.2}
              filter={`url(#${id("blur")})`}
            />
          ),
          shape: (s) => {
            const d = shapePath(s);
            if (s.kind === "line" || s.kind === "arc") {
              return (
                <g filter={`url(#${id("soft")})`}>
                  <path
                    d={d}
                    fill="none"
                    style={{ stroke: personaTone(s.tone) }}
                    data-tone
                    strokeWidth={s.w}
                    strokeLinecap="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="white"
                    strokeOpacity={0.4}
                    strokeWidth={s.w * 0.32}
                    strokeLinecap="round"
                    transform={`translate(${-s.w * 0.12} ${-s.w * 0.18})`}
                  />
                </g>
              );
            }
            const [x0, y0, x1, y1] = shapeBox(s);
            const w = x1 - x0;
            const h = y1 - y0;
            return (
              <g filter={s.role === "sign" ? undefined : `url(#${id("soft")})`}>
                <path d={d} fill={`url(#${id(`g-${s.tone}`)})`} data-tone />
                {big.has(s.role) && w > 20 ? (
                  <ellipse
                    cx={x0 + w * 0.32}
                    cy={y0 + h * 0.22}
                    rx={w * 0.2}
                    ry={h * 0.1}
                    transform={`rotate(-22 ${x0 + w * 0.32} ${y0 + h * 0.22})`}
                    fill="white"
                    opacity={0.5}
                    filter={`url(#${id("blur")})`}
                  />
                ) : null}
              </g>
            );
          },
          eye: (m) => {
            if (m.mode === "stroke")
              return (
                <path
                  d={m.d}
                  fill="none"
                  style={{ stroke: anatomy.screen ? "var(--t-glow)" : "var(--t-ink)" }}
                  strokeWidth={m.w * 1.15}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter={anatomy.screen ? `url(#${id("glow")})` : undefined}
                />
              );
            if (anatomy.screen)
              return <path d={m.d} style={{ fill: "var(--t-glow)" }} data-tone filter={`url(#${id("glow")})`} />;
            const k = Math.min(m.rx, m.ry);
            return (
              <>
                <path d={m.d} fill={`url(#${id("bead")})`} />
                <circle cx={m.cx + m.rx * 0.32} cy={m.cy - m.ry * 0.34} r={k * 0.36} fill="white" />
                <circle cx={m.cx - m.rx * 0.3} cy={m.cy + m.ry * 0.36} r={k * 0.14} fill="white" opacity={0.7} />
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
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <>
                <path d={m.d} style={{ fill: anatomy.screen ? "var(--t-glow)" : "var(--t-ink)" }} />
                {anatomy.screen ? null : (
                  <ellipse
                    cx={m.cx}
                    cy={m.cy + m.ry * 0.55}
                    rx={m.rx * 0.5}
                    ry={m.ry * 0.32}
                    style={{ fill: "var(--t-blush)" }}
                  />
                )}
              </>
            ),
          faceExtra: living
            ? () => {
                const e = anatomy.eyes;
                const left = e[0];
                const right = e[e.length - 1];
                if (!left || !right) return null;
                const y = left.cy + left.ry + 5;
                const dx = Math.max(left.rx, 4) + 2;
                return (
                  <g filter={`url(#${id("blur")})`} opacity={0.85}>
                    <ellipse
                      cx={left.cx - (e.length > 1 ? 1 : dx + 4)}
                      cy={y}
                      rx={4.6}
                      ry={2.6}
                      style={{ fill: "var(--t-blush)" }}
                    />
                    <ellipse
                      cx={right.cx + (e.length > 1 ? 1 : dx + 4)}
                      cy={y}
                      rx={4.6}
                      ry={2.6}
                      style={{ fill: "var(--t-blush)" }}
                    />
                  </g>
                );
              }
            : undefined,
        }}
      />
    </>
  );
}
