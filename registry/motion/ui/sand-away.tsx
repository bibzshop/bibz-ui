"use client";

/**
 * SandAway — organic sand-grain disintegration and reformation transition.
 *
 * Samples real pixel colors from an image (`src` or a nested `<img>`) onto an
 * offscreen Canvas2D, or builds a theme-tokenized grain field for arbitrary DOM
 * elements (cards, list rows, badges, alerts). A directional sweep peels the
 * element away as wind-blown particles with curl turbulence, and can run in
 * reverse (`dissolved={false}`) to reform the element from drifting grains.
 *
 * Props: `dissolved`, `defaultDissolved`, `onDissolvedChange`, `onComplete`,
 * `direction`, `grainSize`, `duration`, `turbulence`, `wind`, `trigger`,
 * `src`, `alt`, `aspectRatio`, `effect`, `children`.
 */
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { useReducedMotion } from "@/registry/motion/lib/view";

export type SandDirection = "right" | "left" | "up" | "down" | "scatter";
export type SandTrigger = "manual" | "click" | "hover";

export interface SandAwayHandle {
  dissolve: () => void;
  reform: () => void;
  toggle: () => void;
}

export interface SandAwayProps extends React.ComponentPropsWithoutRef<"div"> {
  /** Controlled dissolved state. `true` = blown away into sand; `false` = solid. */
  dissolved?: boolean;
  /** Uncontrolled starting state. Default `false`. */
  defaultDissolved?: boolean;
  /** Fires when uncontrolled/triggered state toggles. */
  onDissolvedChange?: (dissolved: boolean) => void;
  /** Fires once the dissolve or reform animation settles. */
  onComplete?: (state: "dissolved" | "reformed") => void;
  /** Wind sweep direction. Default `"right"`. */
  direction?: SandDirection;
  /** Grain size in CSS pixels (2–6). Default `3`. */
  grainSize?: number;
  /** Animation duration in seconds. Default `0.9`. */
  duration?: number;
  /** Organic curl / drift noise intensity (0–2). Default `1`. */
  turbulence?: number;
  /** Wind push multiplier (0.5–2.5). Default `1`. */
  wind?: number;
  /** Built-in interaction trigger when uncontrolled. Default `"manual"`. */
  trigger?: SandTrigger;
  /** Optional convenience image URL (alternative to passing `children`). */
  src?: string;
  /** Alternative text when using `src`. */
  alt?: string;
  /** CSS aspect-ratio applied when using `src`. Default `"16 / 10"`. */
  aspectRatio?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

interface Grain {
  /** Origin position in element CSS pixels. */
  ox: number;
  oy: number;
  /** Normalized activation threshold along the sweep wave (0..0.68). */
  delay: number;
  /** Travel span in seconds (normalized fraction of total duration). */
  span: number;
  /** Horizontal and vertical drift velocity vector. */
  vx: number;
  vy: number;
  /** Turbulence phase and amplitude. */
  phase: number;
  swirl: number;
  /** Grain size in CSS pixels. */
  size: number;
  /** `rgb()` colour and its own alpha. */
  color: string;
  a: number;
}

const MAX_GRAINS = 4200;
const CANVAS_PAD = 72;

function seeded(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function parseColorRgb(el: HTMLElement, token: string, fallback: [number, number, number]): [number, number, number] {
  if (typeof window === "undefined") return fallback;
  try {
    const probe = document.createElement("canvas");
    probe.width = 1;
    probe.height = 1;
    const ctx = probe.getContext("2d");
    if (!ctx) return fallback;
    const raw = getComputedStyle(el).getPropertyValue(token).trim();
    if (!raw) return fallback;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    return [data[0] ?? fallback[0], data[1] ?? fallback[1], data[2] ?? fallback[2]];
  } catch {
    return fallback;
  }
}

function buildGrains(
  host: HTMLElement,
  width: number,
  height: number,
  direction: SandDirection,
  grainSize: number,
  turbulence: number,
  wind: number,
): Grain[] {
  const safeW = Math.max(16, Math.round(width));
  const safeH = Math.max(16, Math.round(height));
  const targetStep = Math.max(2, Math.round(grainSize));
  const minStepForCap = Math.ceil(Math.sqrt((safeW * safeH) / MAX_GRAINS));
  const step = Math.max(targetStep, minStepForCap);

  const rand = seeded(safeW * 31 + safeH * 17 + step * 7);

  // Attempt to sample pixels from a direct or nested <img>.
  let pixels: Uint8ClampedArray | null = null;
  let imgW = safeW;
  let imgH = safeH;
  const img = host.querySelector("img");
  if (img?.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
    try {
      const off = document.createElement("canvas");
      off.width = safeW;
      off.height = safeH;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (octx) {
        // Object-cover math so sampled pixels match the rendered crop.
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const boxRatio = safeW / safeH;
        let dw = safeW;
        let dh = safeH;
        let dx = 0;
        let dy = 0;
        if (imgRatio > boxRatio) {
          dw = safeH * imgRatio;
          dx = (safeW - dw) / 2;
        } else {
          dh = safeW / imgRatio;
          dy = (safeH - dh) / 2;
        }
        octx.drawImage(img, dx, dy, dw, dh);
        pixels = octx.getImageData(0, 0, safeW, safeH).data;
        imgW = safeW;
        imgH = safeH;
      }
    } catch {
      pixels = null;
    }
  }

  // Fallback palette sampled from active theme tokens for arbitrary DOM nodes.
  const fg = parseColorRgb(host, "--foreground", [225, 228, 236]);
  const accent = parseColorRgb(host, "--primary", [110, 140, 255]);
  const muted = parseColorRgb(host, "--muted-foreground", [145, 152, 168]);
  const surface = parseColorRgb(host, "--card", [36, 40, 50]);
  const border = parseColorRgb(host, "--border", [90, 96, 112]);

  const grains: Grain[] = [];
  const cx = safeW / 2;
  const cy = safeH / 2;
  const maxDist = Math.hypot(cx, cy) || 1;

  for (let y = Math.floor(step / 2); y < safeH; y += step) {
    for (let x = Math.floor(step / 2); x < safeW; x += step) {
      let r: number;
      let g: number;
      let b: number;
      let a = 1;

      if (pixels) {
        const idx = (clamp(y, 0, imgH - 1) * imgW + clamp(x, 0, imgW - 1)) * 4;
        a = (pixels[idx + 3] ?? 255) / 255;
        if (a < 0.08) continue;
        r = pixels[idx] ?? 200;
        g = pixels[idx + 1] ?? 200;
        b = pixels[idx + 2] ?? 200;
      } else {
        // Structured DOM-card grain field: crisp border rim, accent band, text bands, card body.
        const onEdge = x < step * 1.6 || x > safeW - step * 1.6 || y < step * 1.6 || y > safeH - step * 1.6;
        const inAccent = y < safeH * 0.24 && x < safeW * 0.45 && rand() < 0.45;
        const inTextBand = y > safeH * 0.3 && y < safeH * 0.78 && x > safeW * 0.08 && x < safeW * 0.82 && rand() < 0.36;
        const pick = onEdge ? border : inAccent ? accent : inTextBand ? fg : rand() < 0.35 ? muted : surface;
        const jitter = (rand() - 0.5) * 18;
        r = clamp(Math.round(pick[0] + jitter), 0, 255);
        g = clamp(Math.round(pick[1] + jitter), 0, 255);
        b = clamp(Math.round(pick[2] + jitter), 0, 255);
        a = onEdge ? 0.92 : inTextBand || inAccent ? 0.9 : 0.72;
      }

      const nx = x / safeW;
      const ny = y / safeH;
      const nRand = rand();

      let wave = 0;
      let vx = 0;
      let vy = 0;
      const drift = (64 + rand() * 96) * wind;

      switch (direction) {
        case "right":
          wave = nx * 0.56 + (rand() - 0.5) * 0.14;
          vx = drift * (0.85 + rand() * 0.6);
          vy = (rand() - 0.54) * drift * 0.55 - 12 * wind;
          break;
        case "left":
          wave = (1 - nx) * 0.56 + (rand() - 0.5) * 0.14;
          vx = -drift * (0.85 + rand() * 0.6);
          vy = (rand() - 0.54) * drift * 0.55 - 12 * wind;
          break;
        case "up":
          wave = (1 - ny) * 0.56 + (rand() - 0.5) * 0.14;
          vx = (rand() - 0.5) * drift * 0.7;
          vy = -drift * (0.85 + rand() * 0.65);
          break;
        case "down":
          wave = ny * 0.56 + (rand() - 0.5) * 0.14;
          vx = (rand() - 0.5) * drift * 0.65;
          vy = drift * (0.85 + rand() * 0.65);
          break;
        case "scatter": {
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy) || 1;
          wave = (1 - d / maxDist) * 0.45 + rand() * 0.18;
          const radial = drift * (0.7 + rand() * 0.8);
          vx = (dx / d) * radial + (rand() - 0.5) * 32;
          vy = (dy / d) * radial + (rand() - 0.5) * 32;
          break;
        }
      }

      grains.push({
        ox: x,
        oy: y,
        delay: clamp(wave, 0, 0.58),
        span: 0.34 + nRand * 0.24,
        vx,
        vy,
        phase: rand() * Math.PI * 2,
        swirl: (10 + rand() * 26) * turbulence,
        size: Math.max(1.25, step * (0.68 + rand() * 0.52)),
        color: `rgb(${r} ${g} ${b})`,
        a,
      });
    }
  }

  return grains;
}

function sweepMask(direction: SandDirection, progress: number): { opacity?: number; maskImage?: string } | undefined {
  if (progress <= 0.001) return undefined;
  if (progress >= 0.999) return { opacity: 0 };

  if (direction === "scatter") {
    return { opacity: clamp(1 - progress * 1.45, 0, 1) };
  }

  const angle =
    direction === "right" ? "90deg" : direction === "left" ? "270deg" : direction === "up" ? "0deg" : "180deg";
  // Sweep front leads slightly ahead of the dissolved grains so solid pixels vanish right as grains lift.
  const front = clamp(progress * 128 - 14, -20, 118);
  const soft = 22;
  const start = clamp(front - soft, 0, 100);
  const end = clamp(front + soft, 0, 100);
  const grad = `linear-gradient(${angle}, transparent 0%, transparent ${start.toFixed(1)}%, black ${end.toFixed(1)}%, black 100%)`;
  return { maskImage: grad };
}

export const SandAway = React.forwardRef<SandAwayHandle, SandAwayProps>(function SandAway(
  {
    dissolved: controlledDissolved,
    defaultDissolved = false,
    onDissolvedChange,
    onComplete,
    direction = "right",
    grainSize = 3,
    duration = 0.9,
    turbulence = 1,
    wind = 1,
    trigger = "manual",
    src,
    alt = "",
    aspectRatio = "16 / 10",
    effect = "inherit",
    className,
    style,
    children,
    onClick,
    onPointerEnter,
    onPointerLeave,
    ...props
  },
  ref,
) {
  const m = useMotionPreset();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(hostRef);
  const isControlled = controlledDissolved !== undefined;
  const [internalDissolved, setInternalDissolved] = React.useState(defaultDissolved);
  const isDissolved = isControlled ? controlledDissolved : internalDissolved;

  const contentRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const prevDissolvedRef = React.useRef<boolean>(isDissolved);
  const rafRef = React.useRef<number | null>(null);
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  // How far the sand has gone: 0 = solid, 1 = dissolved. Kept out of React state —
  // a render per frame would redraw the whole subtree.
  const progress = React.useRef(isDissolved ? 1 : 0);
  const [animating, setAnimating] = React.useState(false);

  const setDissolved = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalDissolved(next);
      onDissolvedChange?.(next);
    },
    [isControlled, onDissolvedChange],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      dissolve: () => setDissolved(true),
      reform: () => setDissolved(false),
      toggle: () => setDissolved(!isDissolved),
    }),
    [setDissolved, isDissolved],
  );

  React.useEffect(() => {
    const prev = prevDissolvedRef.current;
    prevDissolvedRef.current = isDissolved;
    if (prev === isDissolved) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const host = hostRef.current;
    const canvas = canvasRef.current;

    // Reduced motion or non-browser test environment: instant/soft opacity transition.
    if (reduced || !host || !canvas) {
      progress.current = isDissolved ? 1 : 0;
      setAnimating(false);
      onCompleteRef.current?.(isDissolved ? "dissolved" : "reformed");
      return;
    }

    const rect = host.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const ctx = canvas.getContext("2d");

    if (!ctx || w < 4 || h < 4) {
      progress.current = isDissolved ? 1 : 0;
      setAnimating(false);
      onCompleteRef.current?.(isDissolved ? "dissolved" : "reformed");
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Grains fly past the frame, never past the page: that would make it scroll sideways.
    const page = document.documentElement;
    const cw = Math.ceil(w + CANVAS_PAD + clamp(page.clientWidth - rect.right, 0, CANVAS_PAD));
    const ch = Math.ceil(h + CANVAS_PAD + clamp(page.scrollHeight - rect.bottom - window.scrollY, 0, CANVAS_PAD));
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grains = buildGrains(host, w, h, direction, grainSize, turbulence, wind);
    const totalMs = Math.max(240, duration * 1000);
    const dissolving = isDissolved;
    // Turned back half-way: carry on from where it is.
    const begun = dissolving ? progress.current : 1 - progress.current;
    let startTime = -1;

    setAnimating(true);

    const tick = (now: number) => {
      if (startTime < 0) startTime = now - begun * totalMs;
      const rawT = clamp((now - startTime) / totalMs, 0, 1);
      // p: 0 = solid, 1 = dissolved
      const p = dissolving ? rawT : 1 - rawT;
      progress.current = p;
      const content = contentRef.current;
      if (content) {
        const mask = sweepMask(direction, p);
        content.style.maskImage = mask?.maskImage ?? "";
        content.style.opacity = `${mask?.opacity ?? 1}`;
      }

      ctx.clearRect(0, 0, cw, ch);

      for (let i = 0; i < grains.length; i += 1) {
        const gr = grains[i]!;
        const local = clamp((p - gr.delay) / gr.span, 0, 1);
        if (local <= 0.002 || local >= 0.998) continue;

        // Smooth acceleration as the grain lifts into the wind.
        const travel = local * local * (1.85 - 0.85 * local);
        const curlX = Math.sin(gr.phase + local * 5.2) * gr.swirl * local;
        const curlY = Math.cos(gr.phase * 1.3 + local * 4.4) * gr.swirl * local;

        const x = CANVAS_PAD + gr.ox + gr.vx * travel + curlX;
        const y = CANVAS_PAD + gr.oy + gr.vy * travel + curlY;

        // Fade in quickly on peel, then taper cleanly to dust.
        const alpha = gr.a * Math.sin(Math.min(1, local * 4.5) * (Math.PI / 2)) * (1 - local) ** 1.15;
        if (alpha <= 0.015) continue;

        const sz = gr.size * (1 - local * 0.42);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = gr.color;
        ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
      }

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        // An empty canvas holds no memory.
        canvas.width = 0;
        canvas.height = 0;
        rafRef.current = null;
        progress.current = dissolving ? 1 : 0;
        setAnimating(false);
        onCompleteRef.current?.(dissolving ? "dissolved" : "reformed");
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isDissolved, direction, grainSize, duration, turbulence, wind, reduced]);

  const contentStyle = React.useMemo<React.CSSProperties | undefined>(() => {
    if (reduced) {
      return {
        opacity: isDissolved ? 0 : 1,
        transition: `opacity ${Math.min(0.22, m.duration.base)}s ease`,
      };
    }
    // While it plays, the frames own the style; at rest this is where they left it.
    return animating ? sweepMask(direction, progress.current) : { opacity: isDissolved ? 0 : 1 };
  }, [direction, animating, isDissolved, reduced, m.duration.base]);

  const handleClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (trigger === "click") setDissolved(!isDissolved);
    onClick?.(e);
  };

  // A click trigger is a button: reachable and pressed from the keyboard too.
  const asButton =
    trigger === "click"
      ? {
          role: "button",
          tabIndex: 0,
          "aria-pressed": isDissolved,
          onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
            if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
            e.preventDefault();
            setDissolved(!isDissolved);
          },
        }
      : undefined;

  const handleEnter: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (trigger === "hover") setDissolved(true);
    onPointerEnter?.(e);
  };

  const handleLeave: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (trigger === "hover") setDissolved(false);
    onPointerLeave?.(e);
  };

  return (
    <div
      ref={hostRef}
      data-slot="sand-away"
      data-state={isDissolved ? "dissolved" : "solid"}
      data-animating={animating ? "true" : "false"}
      {...asButton}
      {...effectProps(effect)}
      onClick={handleClick}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      className={cn(
        "relative select-none",
        trigger === "click" &&
          "cursor-pointer rounded-(--card-radius) outline-none focus-visible:ring-2 focus-visible:ring-ring",
        effectClass(effect),
        className,
      )}
      style={style}
      {...props}
    >
      <div
        ref={contentRef}
        data-slot="sand-away-content"
        inert={isDissolved && trigger === "manual"}
        className={cn("size-full", isDissolved && !animating && "pointer-events-none")}
        style={contentStyle}
      >
        {src ? (
          <div
            className="relative w-full overflow-hidden rounded-(--card-radius) border border-line surface-sunken bg-surface-sunken"
            style={{ aspectRatio }}
          >
            <img src={src} alt={alt} crossOrigin="anonymous" className="size-full object-cover" />
          </div>
        ) : (
          children
        )}
      </div>

      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-slot="sand-away-canvas"
        className="pointer-events-none absolute z-30"
        style={{
          left: -CANVAS_PAD,
          top: -CANVAS_PAD,
          display: animating ? undefined : "none",
        }}
      />
    </div>
  );
});
