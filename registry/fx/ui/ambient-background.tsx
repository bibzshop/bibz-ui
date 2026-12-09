"use client";

/**
 * AmbientBackground — a full-bleed field of dithered embers rising from the
 * bottom and the sides, empty behind the content (`zoneRef`), quickening with
 * `work` and pulsing amber with `attention`. Copied from Maestro
 * (`packages/ui/src/effects/ambient-background.tsx`); the app settings context
 * became props.
 *
 *   <div className="relative min-h-dvh">
 *     <AmbientBackground zoneRef={mainRef} work={0.4} />
 *     <main ref={mainRef}>…</main>
 *   </div>
 *
 * WebGL2 with a canvas 2D fallback and a static CSS one. Adaptive cadence
 * (24/10/6 fps, frozen after a few calm seconds, restarted by a gesture),
 * paused on a hidden tab, one still frame under reduced motion.
 */
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

import type { DitherPattern } from "@/registry/fx/lib/dither-kit/core";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { DitherField } from "@/registry/fx/ui/dither-field/dither-field";
import type { DitherZone } from "@/registry/fx/ui/dither-field/fields";

function sameZone(a: DitherZone | null, b: DitherZone | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1;
}

/**
 * The zone to spare: `target`'s rectangle (insets `T.ambient.zoneInset`), in CSS
 * px in `host`'s frame. Re-measured when either changes size.
 */
function useZone(
  host: RefObject<HTMLElement | null>,
  target: RefObject<Element | null> | undefined,
  on: boolean,
): DitherZone | null {
  const [zone, setZone] = useState<DitherZone | null>(null);
  useEffect(() => {
    const hostEl = host.current;
    const targetEl = target?.current;
    if (!on || !hostEl || !targetEl) {
      setZone(null);
      return;
    }
    const measure = () => {
      const h = hostEl.getBoundingClientRect();
      const r = targetEl.getBoundingClientRect();
      const { side, top, bottom } = T.ambient.zoneInset;
      // The whole central COLUMN: the target's left and right edges, from the top to the bottom
      // of the host, so no dot lands behind the content.
      const next: DitherZone = {
        x0: r.left - h.left + side,
        y0: top,
        x1: r.right - h.left - side,
        y1: h.height - bottom,
      };
      setZone((prev) => (sameZone(prev, next) ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(hostEl);
    ro.observe(targetEl);
    return () => ro.disconnect();
  }, [host, target, on]);
  return zone;
}

export interface AmbientBackgroundProps {
  /** Intensity 0–1 before the Texture dial; 0 mounts nothing. */
  intensity?: number;
  /** How a cell is drawn. */
  pattern?: DitherPattern;
  /** Work in flight 0–1: embers rise faster and the cadence goes up. */
  work?: number;
  /** Something waits for the user 0–1: the ink pulls to amber and pulses. */
  attention?: number;
  /** The element to spare (the content column). */
  zoneRef?: RefObject<Element | null>;
  /** Share of the field kept inside the spared zone (0: empty). */
  zoneFloor?: number;
  /** Frozen (reference captures): `true` or a time in seconds. */
  frozen?: boolean | number;
  forceCanvas2d?: boolean;
  className?: string;
}

/**
 * The ambient field. Put it as the first child of a `relative` container that
 * covers the view; the content goes over it.
 */
export function AmbientBackground({
  intensity = T.defaultIntensity,
  pattern = "dots",
  work = 0,
  attention = 0,
  zoneRef,
  zoneFloor = 0,
  frozen,
  forceCanvas2d,
  className,
}: AmbientBackgroundProps): ReactNode {
  const host = useRef<HTMLDivElement>(null);
  const on = intensity > 0;
  const zone = useZone(host, zoneRef, on);
  if (!on) return null;
  return (
    <div
      ref={host}
      aria-hidden
      data-slot="ambient-background"
      data-pattern={pattern}
      className={["pointer-events-none absolute inset-0 overflow-hidden", className].filter(Boolean).join(" ")}
    >
      <DitherField
        mode="ambient"
        activity={work}
        attention={attention}
        gain={intensity}
        pattern={pattern}
        zoneFloor={zoneFloor}
        adaptive
        {...(zone ? { zone } : {})}
        {...(frozen !== undefined ? { frozen } : {})}
        {...(forceCanvas2d ? { forceCanvas2d: true } : {})}
      />
    </div>
  );
}
