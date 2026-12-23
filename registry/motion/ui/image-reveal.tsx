"use client";

/**
 * ImageReveal — choreographed image entrances inspired by physical optics and
 * printmaking: reeded glass ribs, atmospheric mist, stepped Bayer dithering,
 * analog film develop, hairline curtain wipe, and diagonal mosaic dissolve.
 *
 * Automatically chooses a choreography matching the active theme `effect`
 * (`reveal="auto"`) and adapts its framing and media rendering via
 * `useActiveEffect(effect)`.
 *
 * Props: `src`, `alt`, `reveal`, `effect`, `trigger`, `revealed`, `duration`,
 * `aspectRatio`, `caption`, `className`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import {
  type ComponentEffect,
  cn,
  type EffectProp,
  effectClass,
  effectProps,
  useActiveEffect,
} from "@/registry/core/lib/utils";
import { DitherImage } from "@/registry/fx/ui/dither-image";
import { useReducedMotion, watchView } from "@/registry/motion/lib/view";
import { SandAway } from "@/registry/motion/ui/sand-away";

export type ImageRevealStyle = "auto" | "reeded" | "mist" | "dither" | "film" | "curtain" | "dissolve" | "sand";
export type ResolvedImageRevealStyle = Exclude<ImageRevealStyle, "auto">;
export type ImageRevealTrigger = "mount" | "view" | "hover" | "manual";

export interface ImageRevealProps extends Omit<React.ComponentPropsWithoutRef<"figure">, "children"> {
  /** Image source URL or inline SVG/data URI. */
  src: string;
  /** Accessible alternative text for the image. */
  alt: string;
  /** Reveal choreography. `"auto"` adapts to the active theme `effect`. Default `"auto"`. */
  reveal?: ImageRevealStyle;
  /** Material effect modifier. `"inherit"` follows the active theme `data-effect`. Default `"inherit"`. */
  effect?: EffectProp;
  /** When the reveal plays: on `"mount"`, entering `"view"`, on `"hover"`, or `"manual"`. Default `"mount"`. */
  trigger?: ImageRevealTrigger;
  /** Controlled reveal state; overrides `trigger` when specified. */
  revealed?: boolean;
  /** Animation duration in seconds. Defaults to the active motion preset tempo. */
  duration?: number;
  /** CSS aspect-ratio for the media frame (e.g. `"16 / 10"`, `"4 / 3"`, `"1 / 1"`). */
  aspectRatio?: string;
  /** Optional caption rendered in a precision footer below the frame. */
  caption?: React.ReactNode;
}

/** A layer that has played leaves the page: an invisible backdrop blur still costs one. */
const GONE = { visibility: "hidden" } as const;
const BACK = { visibility: "visible" } as const;

const REED_COUNT = 12;
const REED_INDICES = Array.from({ length: REED_COUNT }, (_, i) => i);

const MOSAIC_COLS = 6;
const MOSAIC_ROWS = 4;
const MOSAIC_CELLS = Array.from({ length: MOSAIC_COLS * MOSAIC_ROWS }, (_, idx) => {
  const row = Math.floor(idx / MOSAIC_COLS);
  const col = idx % MOSAIC_COLS;
  return { idx, row, col, wave: row + col };
});
const MAX_WAVE = MOSAIC_COLS - 1 + (MOSAIC_ROWS - 1);

const FILM_GRAIN_STYLE: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle, color-mix(in oklab, var(--foreground) 18%, transparent) 1px, transparent 1px), radial-gradient(circle, color-mix(in oklab, var(--primary) 16%, transparent) 1px, transparent 1px)",
  backgroundSize: "5px 5px, 7px 7px",
  backgroundPosition: "0 0, 2px 3px",
};

const GRAINIENT_SHEEN_STYLE: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle at 18% 16%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 52%), radial-gradient(circle at 82% 84%, color-mix(in oklab, var(--chart-2) 18%, transparent), transparent 54%), radial-gradient(circle, color-mix(in oklab, var(--foreground) 10%, transparent) 0.75px, transparent 0.75px)",
  backgroundSize: "100% 100%, 100% 100%, 6px 6px",
};

/** Maps the active theme effect to its natural reveal choreography. */
export function resolveRevealStyle(reveal: ImageRevealStyle, activeEffect: ComponentEffect): ResolvedImageRevealStyle {
  if (reveal !== "auto") return reveal;
  switch (activeEffect) {
    case "dither":
      return "dither";
    case "glass":
      return "reeded";
    case "grainient":
      return "film";
    case "afterglow":
      return "curtain";
    case "dot":
      return "dissolve";
    default:
      return "mist";
  }
}

export function ImageReveal({
  src,
  alt,
  reveal = "auto",
  effect = "inherit",
  trigger = "mount",
  revealed,
  duration,
  aspectRatio = "16 / 10",
  caption,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  ...props
}: ImageRevealProps) {
  const m = useMotionPreset();
  const resolvedEffect = useActiveEffect(effect);
  const styleKind = resolveRevealStyle(reveal, resolvedEffect);
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion(frameRef);
  const baseDuration = reduced ? Math.min(0.18, m.duration.fast) : (duration ?? Math.max(0.6, m.duration.slower * 1.6));

  const [internalRevealed, setInternalRevealed] = React.useState<boolean>(trigger === "mount");
  const [ditherSettled, setDitherSettled] = React.useState<boolean>(false);
  const [sandPrimed, setSandPrimed] = React.useState<boolean>(false);

  // Sync uncontrolled reveal state when trigger changes.
  React.useEffect(() => {
    if (revealed !== undefined) return;
    if (trigger === "mount") {
      setInternalRevealed(true);
      return;
    }
    if (trigger === "manual" || trigger === "hover") {
      setInternalRevealed(false);
      return;
    }
    // trigger === "view"
    const el = frameRef.current;
    if (!el) return;
    setInternalRevealed(false);
    return watchView(el, 0.2, (visible) => {
      if (visible) setInternalRevealed(true);
    });
  }, [trigger, revealed]);

  const isRevealed = revealed !== undefined ? revealed : internalRevealed;

  // Stepped Bayer progression for the `dither` choreography.
  React.useEffect(() => {
    if (styleKind !== "dither") {
      setDitherSettled(false);
      return;
    }
    if (!isRevealed) {
      setDitherSettled(false);
      return;
    }
    if (reduced) {
      setDitherSettled(true);
      return;
    }
    setDitherSettled(false);
    const stepMs = Math.round(baseDuration * 420);
    const timer = setTimeout(() => setDitherSettled(true), stepMs);
    return () => clearTimeout(timer);
  }, [styleKind, isRevealed, baseDuration, reduced]);

  // Prime the sand choreography from dissolved → reformed on mount/reveal.
  React.useEffect(() => {
    if (styleKind !== "sand") {
      setSandPrimed(false);
      return;
    }
    if (!isRevealed) {
      setSandPrimed(false);
      return;
    }
    if (reduced) {
      setSandPrimed(true);
      return;
    }
    setSandPrimed(false);
    const id = requestAnimationFrame(() => setSandPrimed(true));
    return () => cancelAnimationFrame(id);
  }, [styleKind, isRevealed, reduced]);

  const handlePointerEnter: React.PointerEventHandler<HTMLElement> = (event) => {
    onPointerEnter?.(event);
    if (revealed === undefined && trigger === "hover") {
      setInternalRevealed(true);
    }
  };

  const handlePointerLeave: React.PointerEventHandler<HTMLElement> = (event) => {
    onPointerLeave?.(event);
    if (revealed === undefined && trigger === "hover") {
      setInternalRevealed(false);
    }
  };

  const keepDithered = resolvedEffect === "dither";
  const isGlass = resolvedEffect === "glass";
  const isAfterglow = resolvedEffect === "afterglow";
  const isGrainient = resolvedEffect === "grainient";

  const renderFinalMedia = () => {
    if (keepDithered) {
      return (
        <DitherImage
          src={src}
          alt={alt}
          active
          mode="dot"
          tone="duotone"
          cellSize={4}
          className="size-full rounded-none border-0"
        />
      );
    }
    return <img src={src} alt={alt} className="block size-full object-cover" />;
  };

  // Media-level entrance state per choreography.
  const mediaMotion = React.useMemo(() => {
    if (reduced) {
      return {
        initial: { opacity: 0 },
        animate: { opacity: isRevealed ? 1 : 0.12 },
        transition: { duration: baseDuration, ease: m.ease.standard },
      };
    }

    switch (styleKind) {
      case "reeded":
        return {
          initial: { opacity: 0.45, scale: 1.045, filter: "blur(6px)" },
          animate: isRevealed
            ? { opacity: 1, scale: 1, filter: "blur(0px)" }
            : { opacity: 0.45, scale: 1.045, filter: "blur(6px)" },
          transition: { duration: baseDuration, ease: m.ease.emphasized },
        };
      case "mist":
        return {
          initial: { opacity: 0.25, scale: 1.06, filter: "blur(12px)" },
          animate: isRevealed
            ? { opacity: 1, scale: 1, filter: "blur(0px)" }
            : { opacity: 0.25, scale: 1.06, filter: "blur(12px)" },
          transition: { duration: baseDuration, ease: m.ease.enter },
        };
      case "film":
        return {
          initial: { opacity: 0.35, scale: 1.03, filter: "grayscale(1) contrast(1.55) brightness(0.45)" },
          animate: isRevealed
            ? { opacity: 1, scale: 1, filter: "grayscale(0) contrast(1) brightness(1)" }
            : { opacity: 0.35, scale: 1.03, filter: "grayscale(1) contrast(1.55) brightness(0.45)" },
          transition: { duration: baseDuration * 1.1, ease: m.ease.emphasized },
        };
      case "curtain":
        return {
          initial: { clipPath: "inset(0 100% 0 0)", scale: 1.03 },
          animate: isRevealed
            ? { clipPath: "inset(0 0% 0 0)", scale: 1 }
            : { clipPath: "inset(0 100% 0 0)", scale: 1.03 },
          transition: { duration: baseDuration, ease: m.ease.standard },
        };
      case "dissolve":
        return {
          initial: { opacity: 0.6, scale: 1.03 },
          animate: isRevealed ? { opacity: 1, scale: 1 } : { opacity: 0.6, scale: 1.03 },
          transition: { duration: baseDuration, ease: m.ease.enter },
        };
      case "dither":
        return {
          initial: { opacity: 0 },
          animate: { opacity: isRevealed && ditherSettled ? 1 : 0 },
          transition: { duration: baseDuration * 0.55, ease: m.ease.standard },
        };
      case "sand":
        return {
          initial: { opacity: 1 },
          animate: { opacity: 1 },
          transition: { duration: 0 },
        };
    }
  }, [styleKind, isRevealed, ditherSettled, baseDuration, reduced, m.ease]);

  return (
    <figure
      data-slot="image-reveal"
      data-reveal={styleKind}
      data-revealed={isRevealed ? "true" : "false"}
      data-trigger={trigger}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={cn("group flex w-full flex-col gap-2", className)}
      {...props}
    >
      <div
        ref={frameRef}
        data-slot="image-reveal-frame"
        {...effectProps(effect)}
        style={{ aspectRatio, ...style }}
        className={cn(
          "relative isolate w-full overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken surface-sunken",
          effectClass(resolvedEffect),
          isGlass && "p-1.5",
          isAfterglow &&
            "border-primary/45 shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_20%,transparent),0_12px_32px_-12px_color-mix(in_oklab,var(--primary)_45%,transparent)] transition-shadow duration-slow group-hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_42%,transparent),0_16px_42px_-10px_color-mix(in_oklab,var(--primary)_62%,transparent)]",
        )}
      >
        <div
          className={cn(
            "relative size-full overflow-hidden bg-surface-sunken surface-sunken",
            isGlass && "rounded-[calc(var(--card-radius)-4px)] border border-line/70",
          )}
        >
          {/* Base revealed image (or fine DitherImage when resolved effect is dither) */}
          {styleKind === "sand" ? (
            <SandAway
              dissolved={!(isRevealed && sandPrimed)}
              direction="right"
              duration={baseDuration}
              grainSize={3}
              className="absolute inset-0 size-full"
            >
              <div className="size-full">{renderFinalMedia()}</div>
            </SandAway>
          ) : (
            <motion.div
              data-slot="image-reveal-media"
              initial={mediaMotion.initial}
              animate={mediaMotion.animate}
              transition={mediaMotion.transition}
              className="absolute inset-0 size-full"
            >
              {renderFinalMedia()}
            </motion.div>
          )}

          {/* Choreography 1: Reeded glass vertical ribs sliding & clearing */}
          {styleKind === "reeded" && !reduced ? (
            <div
              aria-hidden="true"
              data-slot="image-reveal-reeded"
              className="pointer-events-none absolute inset-0 z-10 grid grid-cols-12"
            >
              {REED_INDICES.map((idx) => (
                <motion.div
                  key={idx}
                  initial={{ scaleX: 1, opacity: 1 }}
                  animate={
                    isRevealed ? { scaleX: 0, opacity: 0, transitionEnd: GONE } : { ...BACK, scaleX: 1, opacity: 1 }
                  }
                  transition={{
                    duration: baseDuration * 0.68,
                    delay: isRevealed ? (idx / REED_COUNT) * baseDuration * 0.34 : 0,
                    ease: m.ease.emphasized,
                  }}
                  style={{
                    transformOrigin: "right center",
                    backgroundImage:
                      "linear-gradient(90deg, color-mix(in oklab, var(--foreground) 18%, transparent) 0%, color-mix(in oklab, var(--surface-raised) 44%, transparent) 24%, color-mix(in oklab, var(--background) 34%, transparent) 78%, color-mix(in oklab, var(--foreground) 22%, transparent) 100%)",
                  }}
                  className="h-full border-r border-line/60 backdrop-blur-md"
                />
              ))}
            </div>
          ) : null}

          {/* Choreography 2: Atmospheric mist veil lifting */}
          {styleKind === "mist" && !reduced ? (
            <motion.div
              aria-hidden="true"
              data-slot="image-reveal-mist"
              initial={{ opacity: 1, y: 0 }}
              animate={isRevealed ? { opacity: 0, y: -14, transitionEnd: GONE } : { ...BACK, opacity: 1, y: 0 }}
              transition={{ duration: baseDuration * 0.92, ease: m.ease.enter }}
              className="pointer-events-none absolute inset-0 z-10 backdrop-blur-md"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 42%, color-mix(in oklab, var(--surface-raised) 54%, transparent) 0%, color-mix(in oklab, var(--background) 82%, transparent) 100%)",
              }}
            />
          ) : null}

          {/* Choreography 3: Coarse Bayer dither layer stepping into clarity */}
          {styleKind === "dither" ? (
            <motion.div
              aria-hidden="true"
              data-slot="image-reveal-dither-coarse"
              initial={{ opacity: 1 }}
              animate={{ opacity: isRevealed && ditherSettled ? 0 : 1 }}
              transition={{ duration: baseDuration * 0.55, ease: m.ease.standard }}
              className="pointer-events-none absolute inset-0 z-10"
            >
              <DitherImage
                src={src}
                alt=""
                active
                mode="block"
                tone="duotone"
                cellSize={8}
                className="size-full rounded-none border-0"
              />
            </motion.div>
          ) : null}

          {/* Choreography 4: Analog film exposure chemical tint + grain veil */}
          {styleKind === "film" && !reduced ? (
            <motion.div
              aria-hidden="true"
              data-slot="image-reveal-film"
              initial={{ opacity: 0.92 }}
              animate={isRevealed ? { opacity: 0, transitionEnd: GONE } : { ...BACK, opacity: 0.92 }}
              transition={{ duration: baseDuration * 1.05, ease: m.ease.emphasized }}
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background:
                  "linear-gradient(160deg, color-mix(in oklab, var(--primary) 34%, var(--background)) 0%, color-mix(in oklab, var(--background) 55%, transparent) 60%, color-mix(in oklab, var(--foreground) 18%, transparent) 100%)",
              }}
            >
              <div className="absolute inset-0 opacity-75" style={FILM_GRAIN_STYLE} />
            </motion.div>
          ) : null}

          {/* Choreography 5: Hairline curtain leading scanline */}
          <AnimatePresence>
            {styleKind === "curtain" && isRevealed && !reduced ? (
              <motion.div
                key="curtain-scanline"
                aria-hidden="true"
                data-slot="image-reveal-curtain-edge"
                initial={{ x: "0%", opacity: 0.95 }}
                animate={{ x: "100%", opacity: [0.95, 1, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: baseDuration, ease: m.ease.standard }}
                className="pointer-events-none absolute inset-0 z-20"
              >
                <div className="absolute inset-y-0 left-0 w-px bg-primary shadow-[0_0_16px_2px_color-mix(in_oklab,var(--primary)_72%,transparent)]" />
                <div
                  className="absolute inset-y-0 -left-10 w-10"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 0%, color-mix(in oklab, var(--primary) 28%, transparent) 100%)",
                  }}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Choreography 6: Staggered diagonal mosaic dissolve */}
          {styleKind === "dissolve" && !reduced ? (
            <div
              aria-hidden="true"
              data-slot="image-reveal-dissolve"
              className="pointer-events-none absolute inset-0 z-10 grid grid-cols-6 grid-rows-4"
            >
              {MOSAIC_CELLS.map((cell) => (
                <motion.div
                  key={cell.idx}
                  initial={{ opacity: 1, scale: 1 }}
                  animate={
                    isRevealed ? { opacity: 0, scale: 0.78, transitionEnd: GONE } : { ...BACK, opacity: 1, scale: 1 }
                  }
                  transition={{
                    duration: baseDuration * 0.46,
                    delay: isRevealed ? (cell.wave / MAX_WAVE) * baseDuration * 0.54 : 0,
                    ease: m.ease.enter,
                  }}
                  className="border border-line/35 bg-surface-sunken surface-sunken"
                />
              ))}
            </div>
          ) : null}

          {/* Effect finish: frosted glass specular top hairline & glare */}
          {isGlass ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 8%, color-mix(in oklab, var(--foreground) 52%, transparent) 50%, transparent 92%)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background:
                    "linear-gradient(145deg, color-mix(in oklab, var(--foreground) 14%, transparent) 0%, transparent 38%, color-mix(in oklab, var(--primary) 8%, transparent) 100%)",
                }}
              />
            </>
          ) : null}

          {/* Effect finish: afterglow luminous inner aura */}
          {isAfterglow ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                boxShadow: "inset 0 0 28px -8px color-mix(in oklab, var(--primary) 46%, transparent)",
              }}
            />
          ) : null}

          {/* Effect finish: grainient ambient chromatic sheen */}
          {isGrainient ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-55 mix-blend-soft-light"
              style={GRAINIENT_SHEEN_STYLE}
            />
          ) : null}
        </div>
      </div>

      {caption ? (
        <figcaption
          data-slot="image-reveal-caption"
          className="flex items-center justify-between gap-2 px-0.5 text-xs text-muted-foreground"
        >
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
