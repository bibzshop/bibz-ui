"use client";

/**
 * Pixel: Myne's persona, a 72×72 Bayer-dithered sprite with an ink outline, painted on a canvas
 * and scaled up nearest-neighbour. Copied from Myne (packages/ui/src/lib/persona/ and
 * components/persona/persona.tsx), Leo's own code, into `pixel/`; here its colours are the
 * persona's palette, `kind` adds what the persona is (pixel/pixel-kind.ts) and the persona's moods play on
 * Myne's states and moods. Draws every part of the wardrobe.
 *
 * Props (from `Persona`): `look`, `mood`, `work`, `size`, `framing` (`head` zooms onto the
 * character, as Myne's crop), `still` (one frame), `seed`.
 */
import * as React from "react";

import { usePersonaFrame, usePersonaVisible } from "./clock";
import { resolvePersonaPalette } from "./palette";
import { buildPalette } from "./pixel/pixel-color";
import { blinking, type PixelMood, type PixelState } from "./pixel/pixel-frame";
import { GRID, paintRaster, rasterizePixel, stableCrop } from "./pixel/pixel-render";
import { PERSONA_PARTS, type PersonaLook, type PersonaMood, type PersonaSupport, type PersonaWork } from "./types";

/** Myne's renderer draws the whole wardrobe. */
export const PIXEL_SUPPORT: PersonaSupport = PERSONA_PARTS;

/** What each persona mood plays in Myne's vocabulary: an activity and a feeling. Pure. */
export function pixelAct(mood: PersonaMood, work: PersonaWork = "typing"): { state: PixelState; mood: PixelMood } {
  switch (mood) {
    case "idle":
      return { state: "idle", mood: "neutral" };
    case "sleeping":
      return { state: "idle", mood: "sleepy" };
    case "working":
      return { state: work === "thinking" ? "think" : "type", mood: "neutral" };
    case "attention":
      return { state: "idle", mood: "surprised" };
    case "celebrating":
      return { state: "cheer", mood: "happy" };
    case "listening":
      return { state: "listen", mood: "neutral" };
    case "eating":
      return { state: "eat", mood: "yum" };
    case "error":
      return { state: "idle", mood: "error" };
  }
}

/** A still frame's time: spread by seed, never mid-blink. */
function stillTime(seed: number): number {
  const t = 0.9 + ((seed * 1.7) % 3);
  return blinking(t, 0.4) ? t + 0.4 : t;
}

/** Bumps when the theme or the persona's own colours may have changed. */
function usePaletteVersion(ref: React.RefObject<Element | null>): number {
  const [version, setVersion] = React.useState(0);
  React.useEffect(() => {
    const root = ref.current?.parentElement;
    if (!root || typeof MutationObserver === "undefined") return;
    const bump = () => setVersion((v) => v + 1);
    const io = new MutationObserver(bump);
    io.observe(document.documentElement, { attributes: true });
    io.observe(root, { attributes: true, attributeFilter: ["style"] });
    const dark = window.matchMedia?.("(prefers-color-scheme: dark)");
    dark?.addEventListener("change", bump);
    return () => {
      io.disconnect();
      dark?.removeEventListener("change", bump);
    };
  }, [ref]);
  return version;
}

export function PixelDesign({
  look,
  mood,
  work,
  size,
  framing,
  still,
  seed,
}: {
  look: PersonaLook;
  mood: PersonaMood;
  work: PersonaWork;
  size: number;
  framing: "full" | "head";
  still: boolean;
  seed: number;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const visible = usePersonaVisible(canvasRef, !still);
  const version = usePaletteVersion(canvasRef);
  const act = pixelAct(mood, work);
  const key = JSON.stringify(look);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the look's content.
  const box = React.useMemo(() => (framing === "head" ? stableCrop(look) : ([0, 0, GRID] as const)), [framing, key]);

  const paint = React.useRef<((t: number) => void) | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` and `version` stand for the look and the theme.
  React.useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    const stage = document.createElement("canvas");
    stage.width = GRID;
    stage.height = GRID;
    const sctx = stage.getContext("2d");
    if (!canvas || !root || !ctx || !sctx) {
      paint.current = null;
      return;
    }
    const pal = buildPalette(resolvePersonaPalette(root));
    const image = sctx.createImageData(GRID, GRID);
    paint.current = (t) => {
      paintRaster(rasterizePixel({ look, t, ...act }), look, pal, image.data);
      sctx.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const [sx, sy, s] = box;
      ctx.drawImage(stage, sx, sy, s, s, 0, 0, canvas.width, canvas.height);
    };
    paint.current(still ? stillTime(seed) : performance.now() / 1000 + seed * 0.73);
  }, [key, version, act.state, act.mood, box, still, seed, size]);

  usePersonaFrame(!still && visible, (t) => paint.current?.(t + seed * 0.73), 30);

  // A fixed 2× backing store (as Myne): crisp on 1× screens, the same on server and client.
  const px = Math.round(size * 2);
  return (
    <canvas
      ref={canvasRef}
      width={px}
      height={px}
      data-part="pixel"
      className="block [image-rendering:pixelated]"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
