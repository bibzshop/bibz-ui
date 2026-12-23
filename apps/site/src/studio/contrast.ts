/**
 * The contrast a theme really shows, in light and in dark: the roles are read
 * back from a hidden box that wears the theme, so a style's own colours count
 * as much as the ones picked here. `fixContrast` moves the one colour that
 * misses, in its mode, and leaves everything else alone.
 */
import { hexToOklch } from "@/registry/base/ui/color-picker";
import type { TweakColors } from "@/registry/core/lib/engine";
import { applyTheme, type Theme } from "@/registry/core/lib/theme";
import { contrast, labelOn, reach } from "./schemes";

export type ThemeMode = "light" | "dark";
export type PairId = "text" | "muted" | "label";

export const AA = 4.5;

export const PAIRS: readonly { id: PairId; name: string; long: string }[] = [
  { id: "text", name: "Text", long: "Text on a card" },
  { id: "muted", name: "Quiet text", long: "Quiet text on a card" },
  { id: "label", name: "Button", long: "The label of a main button" },
];

export interface Reading {
  readonly fg: string;
  readonly bg: string;
  readonly ratio: number;
}
export type Readings = Readonly<Record<ThemeMode, Readonly<Record<PairId, Reading>> & { readonly page: string }>>;

export interface Issue {
  readonly mode: ThemeMode;
  readonly pair: PairId;
  readonly ratio: number;
}

let ctx: CanvasRenderingContext2D | null = null;

/** A CSS colour as painted over `ground`, in hex. */
function paintHex(color: string, ground: string): string {
  if (!ctx) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    ctx = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!ctx) return ground;
  for (const fill of [ground, color]) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 1, 1);
  }
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function readContrast(theme: Theme): Readings {
  const read = (mode: ThemeMode) => {
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:0";
    const probe = document.createElement("span");
    box.append(probe);
    document.body.append(box);
    applyTheme(box, { ...theme, mode });
    // The box starts without a look and an ancestor may ease its colours: read the end state.
    probe.style.transition = "none";
    const role = (name: string, ground: string) => {
      probe.style.color = `var(${name})`;
      return paintHex(getComputedStyle(probe).color, ground);
    };
    const page = role("--surface-page", mode === "dark" ? "#000000" : "#ffffff");
    const card = role("--surface-raised", page);
    const fill = role("--primary", page);
    const pair = (fg: string, bg: string): Reading => {
      const front = role(fg, bg);
      return { fg: front, bg, ratio: contrast(front, bg) };
    };
    const out = {
      page,
      text: pair("--text", card),
      muted: pair("--text-muted", card),
      label: pair("--primary-foreground", fill),
    };
    box.remove();
    return out;
  };
  return { light: read("light"), dark: read("dark") };
}

export const issuesOf = (r: Readings): Issue[] =>
  (["light", "dark"] as const).flatMap((mode) =>
    PAIRS.filter((p) => r[mode][p.id].ratio < AA).map((p) => ({ mode, pair: p.id, ratio: r[mode][p.id].ratio })),
  );

const FIELD: Record<PairId, keyof TweakColors> = { text: "text", muted: "muted", label: "accentText" };

/** The exact colours that bring one pair back over 4.5:1. */
function cure(r: Readings, { mode, pair }: Issue): TweakColors {
  const { fg, bg } = r[mode][pair];
  if (pair === "label") return { accent: bg, accentText: labelOn(bg, hexToOklch(bg).h) };
  return { [FIELD[pair]]: reach(hexToOklch(fg), [bg, r[mode].page], AA, mode === "dark") };
}

/** What a mode wears now for the same fields, so writing one mode does not leak into the other. */
const asWorn = (r: Readings, mode: ThemeMode, pair: PairId): TweakColors =>
  pair === "label" ? { accent: r[mode].label.bg, accentText: r[mode].label.fg } : { [FIELD[pair]]: r[mode][pair].fg };

export function fixContrast(theme: Theme, readings: Readings, issues: readonly Issue[]): Theme {
  let { colors, dark } = theme.tweaks;
  for (const issue of issues) {
    const patch = cure(readings, issue);
    if (issue.mode === "dark") dark = { ...(dark ?? colors), ...patch };
    else {
      // Without colours of its own, dark mode would follow the light ones.
      dark ??= colors ?? asWorn(readings, "dark", issue.pair);
      colors = { ...colors, ...patch };
    }
  }
  return { ...theme, tweaks: { ...theme.tweaks, colors, dark } };
}
