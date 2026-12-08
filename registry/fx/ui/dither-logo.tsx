"use client";

/**
 * DitherLogo — a word set in a 5×7 dot-matrix font, in the accent, with a
 * dithered fade from top to bottom. Copied from Maestro
 * (`packages/ui/src/effects/dither-logo.tsx`).
 *
 *   <DitherLogo text="BIBZ" pitch={4} />
 *
 * Main props: `text` (capitals, digits, punctuation; accents are folded),
 * `pitch` (CSS px per dot), `dither` (false = every dot full), `label`. A static
 * canvas, repainted on theme changes.
 */
import { type ReactNode, useRef } from "react";

import { logoSize, paintLogo } from "@/registry/fx/lib/dither-kit/static";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { usePaint } from "@/registry/fx/lib/dither-kit/use-paint";

export interface DitherLogoProps {
  /** The text to draw. */
  text?: string;
  /** Cell side in CSS px. */
  pitch?: number;
  /** Dithered fade (default) or every dot full. */
  dither?: boolean;
  /** Accessible name; defaults to `text`. */
  label?: string;
  className?: string;
}

/** A 5×7 dot-matrix wordmark with a dithered top-to-bottom fade. */
export function DitherLogo(props: DitherLogoProps): ReactNode {
  const dither = { enabled: props.dither ?? true };
  const text = props.text ?? T.logo.text;
  const pitch = props.pitch ?? T.logo.pitch;
  const ref = useRef<HTMLCanvasElement>(null);
  const size = logoSize(text, pitch);
  usePaint(ref, (el, colors) => paintLogo(el, text, pitch, dither.enabled, colors), [text, pitch, dither.enabled]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={props.label ?? text}
      className={["block shrink-0", props.className].filter(Boolean).join(" ")}
      style={{ width: size.width, height: size.height }}
    />
  );
}
