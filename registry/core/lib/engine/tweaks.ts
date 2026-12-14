/**
 * Tweaks: a few numbers and colours laid over the style, so a new look is a
 * five-line JSON instead of a stylesheet. Every field is optional; what is
 * left out stays the style's. Colours are any CSS colour; the rest of the role
 * set (sunken, lines, fills, muted text) is derived from them.
 *
 *   { "radius": 18, "shadow": "float",
 *     "colors": { "page": "#0d2436", "surface": "#13324a", "text": "#fff", "accent": "#5ad1ff" } }
 */

export interface TweakColors {
  readonly page?: string;
  readonly surface?: string;
  readonly text?: string;
  readonly accent?: string;
  /** Text on the accent; defaults to the page colour. */
  readonly accentText?: string;
}

export type ShadowKind = "style" | "none" | "soft" | "float" | "hard" | "glow";

export const SHADOW_KINDS: readonly { readonly id: ShadowKind; readonly name: string }[] = [
  { id: "style", name: "Style" },
  { id: "none", name: "None" },
  { id: "soft", name: "Soft" },
  { id: "float", name: "Float" },
  { id: "hard", name: "Hard offset" },
  { id: "glow", name: "Glow" },
];

export interface Tweaks {
  /** Corner radius of a card in px (controls and overlays get smaller steps). */
  readonly radius?: number;
  readonly shadow?: ShadowKind;
  /** Light mode colours (and dark mode too, unless `dark` is given). */
  readonly colors?: TweakColors;
  readonly dark?: TweakColors;
}

export function parseTweaks(value: unknown): Tweaks {
  if (typeof value !== "object" || value === null) return {};
  const v = value as Record<string, unknown>;
  const colors = (x: unknown): TweakColors | undefined => {
    if (typeof x !== "object" || x === null) return undefined;
    const out: Record<string, string> = {};
    for (const k of ["page", "surface", "text", "accent", "accentText"]) {
      const c = (x as Record<string, unknown>)[k];
      if (typeof c === "string") out[k] = c;
    }
    return Object.keys(out).length ? out : undefined;
  };
  const out: { -readonly [K in keyof Tweaks]: Tweaks[K] } = {};
  if (typeof v.radius === "number" && Number.isFinite(v.radius)) out.radius = Math.min(64, Math.max(0, v.radius));
  if (SHADOW_KINDS.some((s) => s.id === v.shadow) && v.shadow !== "style") out.shadow = v.shadow as ShadowKind;
  const light = colors(v.colors);
  const dark = colors(v.dark);
  if (light) out.colors = light;
  if (dark) out.dark = dark;
  return out;
}

const mix = (a: string, p: number, b: string) => `color-mix(in oklab, ${a} ${p}%, ${b})`;

function colorVars(c: TweakColors): Record<string, string> {
  const vars: Record<string, string> = {};
  const page = c.page;
  const text = c.text;
  const surface = c.surface ?? page;
  if (page) {
    vars["--surface-page"] = page;
    vars["--surface-sunken"] = text ? mix(text, 4, page) : page;
  }
  if (surface) {
    vars["--surface-base"] = page ? mix(surface, 50, page) : surface;
    vars["--surface-raised"] = surface;
    vars["--surface-overlay"] = surface;
    vars["--surface-floating"] = surface;
  }
  if (text) {
    vars["--text"] = text;
    const ground = surface ?? "transparent";
    vars["--text-muted"] = mix(text, 62, ground);
    vars["--text-subtle"] = mix(text, 45, ground);
    vars["--line-subtle"] = mix(text, 6, ground);
    vars["--line"] = mix(text, 12, ground);
    vars["--line-strong"] = mix(text, 28, ground);
    vars["--line-control"] = mix(text, 18, ground);
    vars["--fill-secondary"] = mix(text, 6, ground);
    vars["--fill-muted"] = mix(text, 5, ground);
    vars["--fill-hover"] = mix(text, 7, ground);
    vars["--fill-hover-text"] = text;
  }
  if (c.accent) {
    vars["--primary"] = c.accent;
    vars["--ring"] = c.accent;
    vars["--primary-foreground"] = c.accentText ?? page ?? "white";
  }
  return vars;
}

function shadowVars(kind: ShadowKind): Record<string, string> {
  const ink = "var(--text)";
  const sets: Record<Exclude<ShadowKind, "style">, [string, string, string, string]> = {
    none: ["0 0 0 0 transparent", "0 0 0 0 transparent", "0 0 0 0 transparent", "0 0 0 0 transparent"],
    soft: [
      "0 1px 2px oklch(0 0 0 / 0.05), 0 4px 12px oklch(0 0 0 / 0.05)",
      "0 6px 18px -4px oklch(0 0 0 / 0.14)",
      "0 18px 40px -10px oklch(0 0 0 / 0.22)",
      "0 1px 2px oklch(0 0 0 / 0.06)",
    ],
    float: [
      "0 10px 30px -10px oklch(0 0 0 / 0.3)",
      "0 14px 40px -8px oklch(0 0 0 / 0.35)",
      "0 24px 60px -12px oklch(0 0 0 / 0.45)",
      "0 4px 12px -4px oklch(0 0 0 / 0.25)",
    ],
    hard: [`5px 5px 0 ${ink}`, `6px 6px 0 ${ink}`, `8px 8px 0 ${ink}`, `3px 3px 0 ${ink}`],
    glow: [
      "0 0 0 1px color-mix(in oklab, var(--primary) 25%, transparent), 0 8px 30px -8px color-mix(in oklab, var(--primary) 45%, transparent)",
      "0 0 0 1px color-mix(in oklab, var(--primary) 30%, transparent), 0 12px 40px -8px color-mix(in oklab, var(--primary) 50%, transparent)",
      "0 0 0 1px color-mix(in oklab, var(--primary) 35%, transparent), 0 20px 60px -10px color-mix(in oklab, var(--primary) 55%, transparent)",
      "0 0 16px -4px color-mix(in oklab, var(--primary) 50%, transparent)",
    ],
  };
  if (kind === "style") return {};
  const [raised, overlay, floating, control] = sets[kind];
  return {
    "--surface-raised-shadow": raised,
    "--surface-overlay-shadow": overlay,
    "--surface-floating-shadow": floating,
    "--control-shadow": control,
  };
}

function radiusVars(r: number): Record<string, string> {
  const px = (k: number) => `${Math.round(r * k * 10) / 10}px`;
  return {
    "--shape-sm": px(0.33),
    "--shape-md": px(0.5),
    "--shape-lg": px(0.67),
    "--shape-xl": px(1),
    "--shape-2xl": px(1.33),
    ...(r === 0 ? { "--shape-pill": "0px" } : {}),
  };
}

/** The CSS custom properties of the tweaks, for the light or the dark mode. */
export function tweakVars(tweaks: Tweaks, dark: boolean): Record<string, string> {
  const colors = dark && tweaks.dark ? tweaks.dark : tweaks.colors;
  return {
    ...(colors ? colorVars(colors) : {}),
    ...(tweaks.shadow ? shadowVars(tweaks.shadow) : {}),
    ...(tweaks.radius != null ? radiusVars(tweaks.radius) : {}),
  };
}
