"use client";

/**
 * LiquidGlass — a pane that refracts what is behind it, splits its colours on the
 * rim and catches the light on one edge.
 *
 *   <LiquidGlass radius={24} className="p-6">content</LiquidGlass>
 *   <LiquidGlassPane radius={16} />          the bare pane, fills its parent
 *
 * Main props: `radius` (px, the pane's corner), `refraction` (px at the rim),
 * `bezel` (rim width, share of the short side), `frost` (blur px), `gain`
 * (multiplies refraction and frost, as the Texture dial does in `<Effect>`).
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";

export interface LiquidGlassPaneProps {
  /** Refraction depth in CSS pixels at the rim. */
  readonly refraction?: number | undefined;
  /** Width of the curved rim, as a fraction of the shorter side. */
  readonly bezel?: number | undefined;
  /** Corner radius of the pane, CSS pixels. */
  readonly radius?: number | undefined;
  /** Frost behind the refraction, CSS pixels of blur. */
  readonly frost?: number | undefined;
  /** Multiplier on refraction (≤ 2.5×) and frost (≤ 2×). */
  readonly gain?: number | undefined;
}

/** How much further the rim pulls red than green, and green than blue: light splits on a thick edge. */
const DISPERSION = 0.05;

/** One channel at a time, the others black: each is bent by its own amount, then they are added back. */
const CHANNELS = [
  { id: "red", matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", pull: 1 + DISPERSION },
  { id: "green", matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", pull: 1 },
  { id: "blue", matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", pull: 1 - DISPERSION },
] as const;

/**
 * The box becomes a pane that REFRACTS what is behind it: the rim bends the
 * backdrop inward the way a thick convex edge does and splits its colours, the
 * middle stays flat and only frosted.
 *
 * A displacement map says, per pixel, how far to pull the backdrop along x and y
 * (128 = not at all); `feDisplacementMap` reads it, once per colour channel, from
 * `backdrop-filter: url(#filter)`. The map is a rounded-box distance field,
 * drawn at half resolution, and only again when the size settles.
 *
 * Only Chromium runs an SVG filter there. Elsewhere, and until the size is known,
 * the pane is frosted, saturated and lit on the same rim. No frames either way.
 */
export function LiquidGlassPane({ gain = 1, ...p }: LiquidGlassPaneProps) {
  const radius = p.radius ?? 16;
  const bezelRatio = p.bezel ?? 0.22;
  const frost = (p.frost ?? 3) * Math.min(2, gain);
  const refraction = (p.refraction ?? 36) * Math.min(2.5, gain);

  const ref = React.useRef<HTMLDivElement | null>(null);
  const filterId = `fx-glass-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null);
  const [map, setMap] = React.useState<string | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined" || !supportsSvgBackdrop()) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const drawn = map !== null;
  React.useEffect(() => {
    if (!size || size.w < 8 || size.h < 8) return;
    const draw = () =>
      setMap(displacementMap(size.w, size.h, radius, Math.max(8, Math.min(size.w, size.h) * bezelRatio)));
    // While the box is resized the last map is stretched over it: one drawing at the end is enough.
    const timer = setTimeout(draw, drawn ? 140 : 0);
    return () => clearTimeout(timer);
  }, [size, radius, bezelRatio, drawn]);

  const backdrop = map ? `url(#${filterId}) saturate(150%)` : `blur(${Math.max(10, frost * 4)}px) saturate(180%)`;

  return (
    <div
      ref={ref}
      data-fx-fill="liquid-glass"
      className="absolute inset-0 shadow-raised"
      style={{
        borderRadius: radius,
        // Enough of the surface colour for text and icons to stay legible on anything.
        backgroundColor: `color-mix(in oklab, var(--surface-raised) ${map ? 30 : 52}%, transparent)`,
        backdropFilter: backdrop,
        WebkitBackdropFilter: backdrop,
      }}
    >
      {/* The light on the edge: full at the top left, gone on the flanks, back faintly where it leaves the glass. */}
      <span className="absolute inset-0 rounded-[inherit] p-[1.25px] [background:conic-gradient(from_-45deg_at_50%_50%,color-mix(in_oklab,white_82%,transparent)_0deg,color-mix(in_oklab,white_14%,transparent)_70deg,color-mix(in_oklab,white_10%,transparent)_130deg,color-mix(in_oklab,white_52%,transparent)_180deg,color-mix(in_oklab,white_10%,transparent)_230deg,color-mix(in_oklab,white_14%,transparent)_290deg,color-mix(in_oklab,white_82%,transparent)_360deg)] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]" />
      {/* The thickness: the rim holds a little light on the lit side and a little shade across from it. */}
      <span
        className="absolute inset-0 rounded-[inherit]"
        style={{
          boxShadow:
            "inset 3px 4px 10px -6px color-mix(in oklab, white 60%, transparent), inset -3px -5px 12px -7px color-mix(in oklab, var(--shade) 45%, transparent)",
        }}
      />
      {map && size ? (
        <svg aria-hidden width="0" height="0" className="absolute" colorInterpolationFilters="sRGB">
          <filter id={filterId} x="0" y="0" width={size.w} height={size.h} filterUnits="userSpaceOnUse">
            <feGaussianBlur in="SourceGraphic" stdDeviation={frost} result="frosted" />
            <feImage href={map} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" result="map" />
            {CHANNELS.map(({ id, matrix, pull }) => (
              <React.Fragment key={id}>
                <feDisplacementMap
                  in="frosted"
                  in2="map"
                  scale={refraction * pull}
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result={`${id}-bent`}
                />
                <feColorMatrix in={`${id}-bent`} values={matrix} result={id} />
              </React.Fragment>
            ))}
            <feBlend in="red" in2="green" mode="screen" result="warm" />
            <feBlend in="warm" in2="blue" mode="screen" />
          </filter>
        </svg>
      ) : null}
    </div>
  );
}

export interface LiquidGlassProps extends LiquidGlassPaneProps, Omit<React.ComponentProps<"div">, "children"> {
  readonly children?: React.ReactNode;
}

/** A glass container: the pane behind, `children` on top. */
export function LiquidGlass({
  refraction,
  bezel,
  radius = 16,
  frost,
  gain,
  className,
  style,
  children,
  ...props
}: LiquidGlassProps) {
  return (
    <div
      data-slot="liquid-glass"
      className={cn("relative isolate", className)}
      style={{ borderRadius: radius, ...style }}
      {...props}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <LiquidGlassPane refraction={refraction} bezel={bezel} radius={radius} frost={frost} gain={gain} />
      </div>
      {children}
    </div>
  );
}

function supportsSvgBackdrop(): boolean {
  if (typeof navigator === "undefined" || typeof CSS === "undefined") return false;
  const ua = navigator.userAgent;
  // Safari and Firefox parse `url()` in backdrop-filter and then ignore it, so
  // `CSS.supports` alone would say yes and paint nothing.
  return /\bChrom(e|ium)\//.test(ua) && !/\bFirefox\//.test(ua) && CSS.supports("backdrop-filter", "url(#a)");
}

/** Signed distance to a rounded box centred on the origin (negative inside). */
function roundedBoxSdf(x: number, y: number, hw: number, hh: number, r: number): number {
  const qx = Math.abs(x) - (hw - r);
  const qy = Math.abs(y) - (hh - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  return outside + Math.min(Math.max(qx, qy), 0) - r;
}

const maps = new Map<string, string | null>();

/** One drawing per shape: twenty chips of one size share it. */
function displacementMap(w: number, h: number, radius: number, bezel: number): string | null {
  const key = [w, h, radius, Math.round(bezel)].join();
  const known = maps.get(key);
  if (known !== undefined) return known;
  if (maps.size > 24) maps.clear();
  const map = drawMap(w, h, radius, bezel);
  maps.set(key, map);
  return map;
}

/**
 * The displacement map as a PNG data URL. Inside the bezel each
 * pixel is pulled along the inward normal of the rounded box, the more so the
 * closer it is to the rim.
 */
function drawMap(w: number, h: number, radius: number, bezel: number): string | null {
  const scale = 0.5;
  const mw = Math.max(1, Math.round(w * scale));
  const mh = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = mw;
  canvas.height = mh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(mw, mh);
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw, hh);

  const data = img.data;
  for (let py = 0; py < mh; py += 1) {
    const y = (py + 0.5) / scale - hh;
    for (let px = 0; px < mw; px += 1) {
      const x = (px + 0.5) / scale - hw;
      const o = (py * mw + px) * 4;
      const sdf = roundedBoxSdf(x, y, hw, hh, r);
      const depth = -sdf;
      let vx = 0;
      let vy = 0;
      // Past the rim too: the map is stretched, and its last pixels show.
      if (depth > -4 && depth < bezel) {
        const gx = roundedBoxSdf(x + 1, y, hw, hh, r) - roundedBoxSdf(x - 1, y, hw, hh, r);
        const gy = roundedBoxSdf(x, y + 1, hw, hh, r) - roundedBoxSdf(x, y - 1, hw, hh, r);
        const len = Math.hypot(gx, gy) || 1;
        // A thick edge: the pull is whole at the rim and dies away towards the flat middle.
        const mag = (1 - Math.max(0, depth) / bezel) ** 1.7;
        // Inward normal = −∇sdf: the rim samples the backdrop from further in.
        vx = (-gx / len) * mag;
        vy = (-gy / len) * mag;
      }
      data[o] = 128 + vx * 127;
      data[o + 1] = 128 + vy * 127;
      data[o + 2] = 128;
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}
