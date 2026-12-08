// The mascot's eight tints, read once per theme change (never per frame) from overridable
// custom properties on the host, each falling back to a library role:
// - ember = accent (`--agent-mascot-accent`, else `--primary`), hot = accent mixed toward white
//   (`--agent-mascot-hot`), deep = ember darkened;
// - amber = `--warning`, red = `--destructive`, water = `--info`, leaf = `--success`,
//   smoke = `--muted-foreground`, ink = `--foreground` (each overridable as `--agent-mascot-<name>`).
// The `colors` prop wins over all of these. A look's preset colour (cobalt…) is the mascot's own
// palette: it replaces the accent (unless `colors.accent` is given), its hot tint mixed toward white.
// Copied from Maestro (packages/ui/src/bot/palette.ts), Leo's own code.
import { hexToRgba, parseCssColor, type Rgba, rgbaToCss } from "./color";
import { ACCENT_PRESET_HEX, BOT_FALLBACK, BOT_PRESET_HOT_WHITE, BOT_SHIFT } from "./constants";
import { bLerp, T } from "./grid";
import type { BotColor } from "./types";

/** The colours the mascot reads, each a CSS colour (`var(--chart-2)`, `currentColor`, `#0af`…). */
export interface BotColors {
  accent: string;
  hot: string;
  ink: string;
  faint: string;
  amber: string;
  red: string;
  water: string;
  leaf: string;
}

const ROLE: Record<Exclude<keyof BotColors, "hot">, string> = {
  accent: "var(--primary)",
  ink: "var(--foreground)",
  faint: "var(--muted-foreground)",
  amber: "var(--warning)",
  red: "var(--destructive)",
  water: "var(--info)",
  leaf: "var(--success)",
};

/** The CSS value each colour resolves, before the `colors` prop. */
function cssValue(name: keyof BotColors, accent: string): string {
  const fallback = name === "hot" ? `color-mix(in oklab, ${accent} 65%, white)` : ROLE[name];
  return `var(--agent-mascot-${name}, ${fallback})`;
}

export interface BotPalette {
  /** Fingerprint of the colours: the cache key of frozen renders. */
  key: string;
  /** The eight tints, in `TINTS` order. */
  tints: readonly Rgba[];
  /** Text ink: the faint unlit dots. */
  ink: Rgba;
  /** Targets of the three ember zones when the mascot worries (amber) or panics (red). */
  warm: readonly [Rgba, Rgba, Rgba];
  alarm: readonly [Rgba, Rgba, Rgba];
}

function mix(a: Rgba, b: Rgba, k: number): Rgba {
  return [bLerp(a[0], b[0], k), bLerp(a[1], b[1], k), bLerp(a[2], b[2], k), bLerp(a[3], b[3], k)];
}

function scaled(a: Rgba, k: number): Rgba {
  return [a[0] * k, a[1] * k, a[2] * k, a[3]];
}

const WHITE: Rgba = [1, 1, 1, 1];

/** Builds the palette from colours already read (testable without a DOM). */
export function makeBotPalette(c: {
  accent: Rgba;
  hot: Rgba;
  ink: Rgba;
  faint: Rgba;
  amber: Rgba;
  red: Rgba;
  water: Rgba;
  leaf: Rgba;
}): BotPalette {
  const ember = c.accent;
  const hot = mix(mix(c.accent, c.hot, BOT_SHIFT.hotMix), c.ink, BOT_SHIFT.hotInkMix);
  const deep = scaled(c.accent, BOT_SHIFT.deep);
  const tints: Rgba[] = [ember, hot, deep, c.amber, c.red, c.water, c.leaf, c.faint];
  const warm: [Rgba, Rgba, Rgba] = [
    c.amber,
    mix(c.amber, c.ink, BOT_SHIFT.hotInk),
    scaled(c.amber, BOT_SHIFT.deepWarm),
  ];
  const alarm: [Rgba, Rgba, Rgba] = [
    c.red,
    mix(c.red, c.ink, BOT_SHIFT.alarmHotInk),
    scaled(c.red, BOT_SHIFT.deepAlarm),
  ];
  const key = [...tints, c.ink, ...warm, ...alarm].map((v) => v.map((x) => Math.round(x * 255)).join(",")).join("|");
  return { key, tints, ink: c.ink, warm, alarm };
}

/** Reads the colours on `host` (custom properties inherit: the theme of the surrounding block). */
export function readBotPalette(host: Element, color: BotColor, colors: Partial<BotColors> = {}): BotPalette {
  const fb = BOT_FALLBACK;
  const preset = color === "accent" || colors.accent ? null : hexToRgba(ACCENT_PRESET_HEX[color]);
  const accentCss = colors.accent ?? cssValue("accent", "");
  const get = (name: keyof BotColors, fallback: Rgba): Rgba =>
    parseCssColor(colors[name] ?? cssValue(name, accentCss), host) ?? fallback;
  const accent = preset ?? get("accent", fb.accent);
  return makeBotPalette({
    accent,
    hot: preset && !colors.hot ? mix(preset, WHITE, BOT_PRESET_HOT_WHITE) : get("hot", fb.hot),
    ink: get("ink", fb.ink),
    faint: get("faint", fb.muted),
    amber: get("amber", accent),
    red: get("red", accent),
    water: get("water", accent),
    leaf: get("leaf", accent),
  });
}

/** A tint's colour, shifted toward amber (`warn`) or red (`alarm`) for the ember zones. */
export function botTintColor(p: BotPalette, tint: number, warn: number, alarm: number): Rgba {
  let c = p.tints[tint] ?? p.tints[0] ?? BOT_FALLBACK.accent;
  if (tint === T.EMBER || tint === T.HOT || tint === T.DEEP) {
    const w = p.warm[tint];
    const a = p.alarm[tint];
    if (w && warn > 0) c = mix(c, w, warn);
    if (a && alarm > 0) c = mix(c, a, alarm);
  }
  return c;
}

export function botCss(c: Rgba, alpha = 1): string {
  return rgbaToCss(c, alpha);
}
