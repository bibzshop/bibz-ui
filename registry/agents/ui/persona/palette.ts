// A persona's palette: three colours (main, secondary, glow) and their shades, as CSS custom
// properties every design reads (`var(--persona-main)`…). The main colour is a theme role, so a
// persona follows the palette; the secondary is derived from it as in Myne's persona (complement,
// analog, deep) or is one of a few fixed paints (ink, cream, gold); the glow is a fixed light. These
// fixed paints are illustration colours, like the mascot's presets: they are not UI surfaces.
import { PERSONA_COLOR_VAR, type PersonaGlow, type PersonaLook, type PersonaSecondary } from "./types";

/** Every colour a design may use, by name: `var(--persona-<name>)`. */
export const PERSONA_PALETTE = [
  "main",
  "main-light",
  "main-dark",
  "main-deep",
  "second",
  "second-light",
  "second-dark",
  "glow",
  "ink",
  "white",
  "metal",
  "metal-dark",
  "gold",
  "pink",
] as const;
export type PersonaPaletteName = (typeof PERSONA_PALETTE)[number];

const MAIN = "var(--persona-main)";

const SECONDARY: Record<PersonaSecondary, string> = {
  complement: `oklch(from ${MAIN} 0.74 min(c, 0.14) calc(h + 180))`,
  analog: `oklch(from ${MAIN} min(0.86, calc(l + 0.06)) c calc(h + 45))`,
  deep: `oklch(from ${MAIN} 0.36 calc(c * 0.8) h)`,
  ink: "oklch(0.29 0.02 285)",
  cream: "oklch(0.92 0.025 85)",
  gold: "oklch(0.83 0.14 82)",
};

const GLOW: Record<PersonaGlow, string> = {
  cyan: "oklch(0.92 0.12 200)",
  lime: "oklch(0.93 0.2 130)",
  sun: "oklch(0.91 0.15 95)",
  pink: "oklch(0.8 0.13 355)",
  white: "oklch(0.99 0 0)",
  orange: "oklch(0.76 0.17 50)",
  lilac: "oklch(0.8 0.1 300)",
};

const TONE = {
  mid: (c: string) => c,
  light: (c: string) => `color-mix(in oklab, ${c} 62%, white)`,
  dark: (c: string) => `color-mix(in oklab, ${c} 70%, black)`,
} as const;

/**
 * The palette of a look as custom properties, to spread on the persona's root `style`. `accent`
 * (a CSS colour) overrides the look's main colour.
 */
export function personaPaletteVars(
  look: Pick<PersonaLook, "color" | "tone" | "secondary" | "glow">,
  accent?: string,
): Record<`--persona-${PersonaPaletteName}`, string> {
  return {
    "--persona-main": TONE[look.tone](accent ?? PERSONA_COLOR_VAR[look.color]),
    "--persona-main-light": `color-mix(in oklab, ${MAIN} 50%, white)`,
    "--persona-main-dark": `color-mix(in oklab, ${MAIN} 58%, black)`,
    "--persona-main-deep": `color-mix(in oklab, ${MAIN} 34%, black)`,
    "--persona-second": SECONDARY[look.secondary],
    "--persona-second-light": "color-mix(in oklab, var(--persona-second) 55%, white)",
    "--persona-second-dark": "color-mix(in oklab, var(--persona-second) 60%, black)",
    "--persona-glow": GLOW[look.glow],
    "--persona-ink": "oklch(0.2 0.015 40)",
    "--persona-white": "oklch(0.985 0.004 90)",
    "--persona-metal": "oklch(0.8 0.01 260)",
    "--persona-metal-dark": "oklch(0.55 0.015 260)",
    "--persona-gold": "oklch(0.8 0.14 80)",
    "--persona-pink": "oklch(0.78 0.12 5)",
  };
}

export type PersonaRgb = readonly [number, number, number];

/**
 * The palette as RGB, read from `element` (which carries the custom properties), for designs that
 * paint pixels on a canvas. Browser only.
 */
export function resolvePersonaPalette(element: Element): Record<PersonaPaletteName, PersonaRgb> {
  const probe = document.createElement("span");
  probe.style.display = "none";
  element.appendChild(probe);
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const out = {} as Record<PersonaPaletteName, PersonaRgb>;
  for (const name of PERSONA_PALETTE) {
    probe.style.color = `var(--persona-${name})`;
    const css = getComputedStyle(probe).color;
    let rgb: PersonaRgb = [128, 128, 128];
    if (ctx) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      rgb = [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
    }
    out[name] = rgb;
  }
  probe.remove();
  return out;
}
