/**
 * Tweaks: a few numbers and colours laid over the style, so a new look is a
 * five-line JSON instead of a stylesheet. Every field is optional; what is
 * left out stays the style's. Colours are any CSS colour; the rest of the role
 * set (sunken, lines, fills, muted text) is derived from them, unless a scale
 * gives its own steps (`fill`, `line`, `muted`).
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
  /** A component's quiet ground (a well, a secondary control); hover and selection step from it. */
  readonly fill?: string;
  /** Borders; the subtle and strong lines step from it. */
  readonly line?: string;
  /** Secondary text; defaults to the text mixed into the surface. */
  readonly muted?: string;
}

export const TWEAK_COLOR_KEYS = ["page", "surface", "text", "accent", "accentText", "fill", "line", "muted"] as const;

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
    for (const k of TWEAK_COLOR_KEYS) {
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

/*
 * Tweaks are written inline on the themed element, so they outrank the style's
 * rules. They must also write every role a style may pin to a literal value
 * (a brand's `--card-radius: 14px`, `--field-fill: white`, `--badge-shadow`):
 * writing only the upstream scale would leave those untouched, and the style
 * would win. See "Tweaks" in docs/style-contract.md.
 */

function colorVars(c: TweakColors, dark: boolean): Record<string, string> {
  const vars: Record<string, string> = {};
  const { page, text } = c;
  const surface = c.surface ?? page;
  const ink = text ?? "var(--text)";
  if (page) {
    vars["--surface-page"] = page;
    // A well sits below the ground: darker in light mode, darker still in dark mode.
    vars["--surface-sunken"] = dark ? mix(page, 70, "black") : mix(ink, 4, page);
    vars["--text-inverse"] = page;
  }
  if (surface) {
    // In dark mode what floats is lighter than what it floats over; in light mode, the surface itself.
    const lift = (p: number) => (dark ? mix(ink, p, surface) : surface);
    vars["--surface-base"] = page ? mix(surface, 50, page) : surface;
    vars["--surface-raised"] = surface;
    vars["--surface-overlay"] = lift(5);
    vars["--surface-floating"] = lift(6);
    vars["--fill-thumb"] = lift(16);
    vars["--field-fill"] = lift(4);
    vars["--control-fill-outline"] = lift(5);
    vars["--control-fill-outline-hover"] = mix(ink, dark ? 11 : 6, surface);
    vars["--fill-selected"] = mix("var(--primary)", dark ? 20 : 12, surface);
  }
  if (text) {
    vars["--text"] = text;
    vars["--surface-inverse"] = text;
    const ground = surface ?? "transparent";
    vars["--text-muted"] = mix(text, 74, ground);
    vars["--text-subtle"] = mix(text, 67, ground);
    vars["--line-subtle"] = mix(text, 6, ground);
    vars["--line"] = mix(text, 12, ground);
    vars["--line-strong"] = mix(text, 28, ground);
    vars["--line-control"] = mix(text, 18, ground);
    vars["--fill-secondary"] = mix(text, 6, ground);
    vars["--fill-muted"] = mix(text, 5, ground);
    vars["--fill-hover"] = mix(text, 7, ground);
    vars["--fill-hover-text"] = text;
    vars["--fill-selected-text"] = text;
    vars["--fill-selected-muted"] = mix(text, 74, ground);
    vars["--secondary-foreground"] = text;
  }
  const ground = surface ?? "var(--surface-raised)";
  if (c.fill) {
    vars["--fill-muted"] = c.fill;
    vars["--fill-secondary"] = c.fill;
    vars["--fill-hover"] = mix(ink, dark ? 6 : 4, c.fill);
  }
  if (c.line) {
    vars["--line"] = c.line;
    vars["--line-subtle"] = mix(c.line, 55, ground);
    vars["--line-control"] = mix(ink, 10, c.line);
    vars["--line-strong"] = mix(ink, 25, c.line);
  }
  if (c.muted) {
    vars["--text-muted"] = c.muted;
    vars["--text-subtle"] = mix(c.muted, 90, ground);
  }
  if (c.accent) {
    vars["--primary"] = c.accent;
    vars["--accent-seed"] = c.accent;
    vars["--ring"] = c.accent;
    vars["--primary-foreground"] = c.accentText ?? page ?? "white";
  }
  return vars;
}

/** Per kind: raised, overlay, floating, control, field, badge. */
type ShadowSet = readonly [string, string, string, string, string, string];

const NONE = "0 0 0 0 transparent";

function shadowVars(kind: ShadowKind, dark: boolean): Record<string, string> {
  const ink = "var(--text)";
  // The ground's own shade (roles.css), doubled on a dark ground where a drop barely shows.
  const shade = (p: number) => `color-mix(in oklab, var(--shade) ${Math.min(90, dark ? p * 2.5 : p)}%, transparent)`;
  const glow = (p: number) => `color-mix(in oklab, var(--primary) ${p}%, transparent)`;
  const sets: Record<Exclude<ShadowKind, "style">, ShadowSet> = {
    none: [NONE, NONE, NONE, NONE, NONE, NONE],
    soft: [
      `0 1px 2px ${shade(5)}, 0 4px 12px -2px ${shade(6)}`,
      `0 2px 4px ${shade(5)}, 0 10px 24px -6px ${shade(13)}`,
      `0 4px 8px ${shade(5)}, 0 24px 48px -12px ${shade(22)}`,
      `0 1px 2px ${shade(8)}`,
      `0 1px 2px ${shade(5)}`,
      NONE,
    ],
    float: [
      `0 2px 4px ${shade(6)}, 0 14px 32px -12px ${shade(28)}`,
      `0 2px 6px ${shade(8)}, 0 18px 40px -10px ${shade(32)}`,
      `0 4px 10px ${shade(8)}, 0 32px 64px -16px ${shade(42)}`,
      `0 1px 2px ${shade(10)}, 0 4px 12px -4px ${shade(22)}`,
      `0 1px 2px ${shade(6)}, 0 2px 6px -2px ${shade(10)}`,
      NONE,
    ],
    hard: [
      `5px 5px 0 ${ink}`,
      `6px 6px 0 ${ink}`,
      `8px 8px 0 ${ink}`,
      `3px 3px 0 ${ink}`,
      `2px 2px 0 ${ink}`,
      `2px 2px 0 ${ink}`,
    ],
    glow: [
      `0 0 0 1px ${glow(25)}, 0 8px 30px -8px ${glow(45)}`,
      `0 0 0 1px ${glow(30)}, 0 12px 40px -8px ${glow(50)}`,
      `0 0 0 1px ${glow(35)}, 0 20px 60px -10px ${glow(55)}`,
      `0 0 16px -4px ${glow(50)}`,
      `0 0 0 1px ${glow(18)}`,
      NONE,
    ],
  };
  if (kind === "style") return {};
  const [raised, overlay, floating, control, field, badge] = sets[kind];
  return {
    "--surface-raised-shadow": raised,
    "--surface-overlay-shadow": overlay,
    "--surface-floating-shadow": floating,
    "--control-shadow": control,
    // Read by a style's recipe that changes a control's depth at rest (a flat
    // outline button, a raised badge): `var(--tweak-control-shadow, <its own>)`.
    "--tweak-control-shadow": control,
    "--tweak-field-shadow": field,
    "--tweak-badge-shadow": badge,
    "--card-shadow": raised,
    "--overlay-shadow": overlay,
    "--button-shadow": control,
    "--field-shadow": field,
    "--badge-shadow": badge,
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
    "--card-radius": px(1),
    "--overlay-radius": px(0.67),
    "--button-radius": px(0.5),
    "--field-radius": px(0.5),
    "--nav-radius": px(0.5),
    "--badge-radius": px(0.5),
  };
}

/** The CSS custom properties of the tweaks, for the light or the dark mode. */
export function tweakVars(tweaks: Tweaks, dark: boolean): Record<string, string> {
  const colors = dark && tweaks.dark ? tweaks.dark : tweaks.colors;
  return {
    ...(colors ? colorVars(colors, dark) : {}),
    ...(tweaks.shadow ? shadowVars(tweaks.shadow, dark) : {}),
    ...(tweaks.radius != null ? radiusVars(tweaks.radius) : {}),
  };
}
