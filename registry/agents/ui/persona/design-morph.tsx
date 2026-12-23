"use client";

/**
 * Morph: a living symbiote. The character is a mass of dark, glossy goo: a scalar field of soft
 * primitives joined by a smooth-min (morph/field.ts, morph/body.ts), turned into a height field and
 * lit per pixel on a small grid (morph/shade.ts: wet specular, a rim in the glow colour, the main
 * colour bleeding through thin goo), then scaled up smoothly on a 2D canvas. Limbs, tentacles,
 * ears, horns and tails are goo that joins the mass; hats, items, glasses and the face are drawn
 * crisp over it (morph/face.ts, morph/wear.ts). Moods ease into one another (morph/pose.ts): a
 * puddle asleep, spikes and torn rows on error, droplets thrown up in celebration. Draws every part
 * of the wardrobe.
 *
 * Props (from `Persona`): `look`, `mood`, `work`, `size`, `framing` (`head`: a square on the
 * face), `still` (one frame, set by `seed`), `seed` (a phase offset).
 */
import * as React from "react";

import { usePersonaFrame, usePersonaVisible } from "./clock";
import { personaExpression } from "./expression";
import { poseOf } from "./morph/morph-pose";
import { createMorph, type MorphColors, type MorphPainter } from "./morph/morph-render";
import { type PersonaRgb, resolvePersonaPalette } from "./palette";
import { PERSONA_PARTS, type PersonaLook, type PersonaMood, type PersonaSupport, type PersonaWork } from "./types";

/** The parts the morph design draws: all of them. */
export const MORPH_SUPPORT: PersonaSupport = PERSONA_PARTS;

const TINTS = { warning: "#eda100", destructive: "#e34948", info: "#2a78d6" } as const;

/** The palette and the mood tints (`--warning`, `--destructive`, `--info`) as RGB, read from `root`. */
function resolveColors(root: Element): MorphColors {
  const probe = document.createElement("span");
  probe.style.display = "none";
  root.appendChild(probe);
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const read = (name: keyof typeof TINTS): PersonaRgb => {
    probe.style.color = `var(--${name}, ${TINTS[name]})`;
    if (!ctx) return [128, 128, 128];
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
  };
  const colors = {
    palette: resolvePersonaPalette(root),
    warning: read("warning"),
    destructive: read("destructive"),
    info: read("info"),
  };
  probe.remove();
  return colors;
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

export function MorphDesign({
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
  const key = JSON.stringify(look);
  const px = Math.round(size * 2);

  const painter = React.useRef<MorphPainter | null>(null);
  const last = React.useRef(0);
  const frame = React.useCallback(
    (t: number, jump: boolean) => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx || !painter.current) return;
      const dt = jump ? 0 : Math.min(0.1, Math.max(0.001, t - last.current));
      last.current = t;
      painter.current.paint(ctx, px, t, poseOf(mood, work), personaExpression(mood, work), dt);
    },
    [mood, work, px],
  );

  // The painter lives as long as the look, the theme and the size; a still frame follows its mood,
  // a live one eases into it on the loop.
  const built = React.useRef("");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` and `version` stand for the look and the theme.
  React.useLayoutEffect(() => {
    const root = canvasRef.current?.parentElement;
    if (!root || !canvasRef.current?.getContext("2d")) {
      painter.current = null;
      return;
    }
    const signature = `${key}|${version}|${size}|${framing}`;
    const fresh = built.current !== signature;
    if (fresh) {
      built.current = signature;
      painter.current = createMorph(look, size, framing, resolveColors(root));
    }
    if (still) frame(1.3 + ((seed * 1.7) % 9), true);
    else if (fresh) frame(performance.now() / 1000 + seed * 0.73, true);
  }, [key, version, size, framing, still, seed, frame]);

  usePersonaFrame(!still && visible, (t) => frame(t + seed * 0.73, false), 30);

  // A fixed 2× backing store (as the pixel design): the same on server and client.
  return (
    <canvas
      ref={canvasRef}
      width={px}
      height={px}
      data-part="morph"
      className="block"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
