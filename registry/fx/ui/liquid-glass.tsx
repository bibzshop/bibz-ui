"use client";

/**
 * LiquidGlass — a pane that refracts what is behind it. Copied from Myne's
 * liquid-glass engine (`components/effects/engines/liquid-glass.tsx`).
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

/**
 * Liquid glass: the box becomes a pane that REFRACTS what is behind it — the
 * rim bends the backdrop inward the way a thick convex edge would, the middle
 * stays flat and only frosted.
 *
 * The technique is kube.io's (« Liquid Glass in CSS and SVG »): a displacement
 * map whose red/green channels encode, per pixel, how far to pull the backdrop
 * along x/y (128 = no pull), fed to `feDisplacementMap` and applied with
 * `backdrop-filter: url(#filter)`. The map is built here on a canvas from the
 * pane's own size — a rounded-box distance field, a squircle bezel profile
 * (Apple's softer flat-to-curve), the pull along the inward normal — at half
 * resolution and stretched, which is invisible after the frost.
 *
 * Only Chromium runs an SVG filter as a backdrop filter. Everywhere else —
 * and until the size is known — the pane is a plain `blur() saturate()`
 * backdrop with the same lit rim, which is what glass looked like before.
 * Static: no frames, nothing to pause.
 */
export function LiquidGlassPane({ gain = 1, ...p }: LiquidGlassPaneProps) {
  const radius = p.radius ?? 16;
  const bezelRatio = p.bezel ?? 0.22;
  const frost = (p.frost ?? 3) * Math.min(2, gain);
  const refraction = (p.refraction ?? 36) * Math.min(2.5, gain);

  const ref = React.useRef<HTMLDivElement | null>(null);
  const filterId = `fx-glass-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null);
  const [refracts, setRefracts] = React.useState(false);

  React.useEffect(() => {
    setRefracts(supportsSvgBackdrop());
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const map = React.useMemo(() => {
    if (!refracts || !size || size.w < 8 || size.h < 8) return null;
    const bezel = Math.max(8, Math.min(size.w, size.h) * bezelRatio);
    return displacementMap(size.w, size.h, radius, bezel);
  }, [refracts, size, radius, bezelRatio]);

  const fallback = `blur(${Math.max(8, frost * 4)}px) saturate(160%)`;
  const backdrop = map ? `url(#${filterId}) saturate(150%)` : fallback;

  return (
    <div
      ref={ref}
      data-fx-fill="liquid-glass"
      // The rim and sheen are the style's raised pane (lit edge, grain) — the
      // inline backdrop below outranks the utility's own blur.
      className="absolute inset-0 shadow-raised surface-raised"
      style={{
        borderRadius: radius,
        // Enough of the surface colour for text and icons to stay legible on anything.
        backgroundColor: "color-mix(in oklab, var(--surface-raised) 36%, transparent)",
        backdropFilter: backdrop,
        WebkitBackdropFilter: backdrop,
      }}
    >
      {map && size ? (
        <svg aria-hidden width="0" height="0" className="absolute" colorInterpolationFilters="sRGB">
          <filter id={filterId} x="0" y="0" width={size.w} height={size.h} filterUnits="userSpaceOnUse">
            <feGaussianBlur in="SourceGraphic" stdDeviation={frost} result="frosted" />
            <feImage href={map} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="frosted" in2="map" scale={refraction} xChannelSelector="R" yChannelSelector="G" />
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

/**
 * The displacement map as a PNG data URL. Per pixel: depth `d` into the pane;
 * inside the bezel, the squircle surface `y = ⁴√(1 − (1 − x)⁴)` is steep at the
 * rim and flat inward, and the pull follows its slope (normalised), along the
 * inward normal of the distance field.
 */
function displacementMap(w: number, h: number, radius: number, bezel: number): string | null {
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

  // Slope of the squircle profile, sampled once along the bezel and
  // normalised by its maximum (the rim itself is vertical — clamp short of it).
  const SAMPLES = 128;
  const slope = new Float32Array(SAMPLES);
  let max = 0;
  for (let i = 0; i < SAMPLES; i += 1) {
    const t = Math.min(0.995, (i + 0.5) / SAMPLES);
    const s = (1 - t) ** 3 * (1 - (1 - t) ** 4) ** -0.75;
    slope[i] = s;
    max = Math.max(max, s);
  }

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
      if (depth > 0 && depth < bezel) {
        const gx = roundedBoxSdf(x + 1, y, hw, hh, r) - roundedBoxSdf(x - 1, y, hw, hh, r);
        const gy = roundedBoxSdf(x, y + 1, hw, hh, r) - roundedBoxSdf(x, y - 1, hw, hh, r);
        const len = Math.hypot(gx, gy) || 1;
        const k = Math.min(SAMPLES - 1, Math.floor((depth / bezel) * SAMPLES));
        const mag = (slope[k] ?? 0) / max;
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
