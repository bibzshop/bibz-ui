/**
 * The active style's colours, as WebGL wants them. A role is resolved where
 * the graph sits (so a preview tile with its own style or palette applies):
 * a hidden probe takes `color: var(<role>)`, the browser computes it
 * (oklch, color-mix, relative colours…), and one pixel of a 2D canvas turns
 * it into `rgba()`, which sigma parses.
 */
import { categorySlot } from "@/registry/graph/ui/graph/graph-model";

export interface GraphTheme {
  /** The style's own series, `--chart-1…5`: what up to five categories wear. */
  series: string[];
  /** `--cat-1…8`, for more; then `--cat-other`. */
  categories: string[];
  other: string;
  /** Nodes without a category. */
  node: string;
  edge: string;
  edgeActive: string;
  label: string;
  labelMuted: string;
  /** The plate that keeps a label readable over nodes and links. */
  labelPlate: string;
  /** The hover halo behind a node and its label. */
  halo: string;
  haloBorder: string;
  haloShadow: string;
  /** The selected node's ring. */
  accent: string;
  /** The canvas itself: the ring that parts a node from the links behind it. */
  ground: string;
  font: string;
  radius: number;
  /** The weight of the style's lines, against a chart's usual 2 px. */
  weight: number;
}

/** The colour of category `index` out of `count`, `-1` for a node without one. */
export function categoryInk(theme: GraphTheme, index: number, count: number): string {
  if (index < 0) return theme.node;
  if (count <= 5) return theme.series[index] ?? theme.other;
  return theme.categories[index] ?? theme.other;
}

export const FALLBACK_THEME: GraphTheme = {
  series: ["#2a78d6", "#eb6834", "#1baf7a", "#4a3aa7", "#e87ba4"],
  categories: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"],
  other: "#b4b4b4",
  node: "#8a8a8a",
  edge: "rgba(120,120,120,0.35)",
  edgeActive: "rgba(80,80,80,0.9)",
  label: "#1a1a1a",
  labelMuted: "#6b6b6b",
  labelPlate: "rgba(255,255,255,0.8)",
  halo: "#ffffff",
  haloBorder: "rgba(0,0,0,0.12)",
  haloShadow: "rgba(0,0,0,0.25)",
  accent: "#1a1a1a",
  ground: "#f5f5f5",
  font: "system-ui, sans-serif",
  radius: 6,
  weight: 1,
};

/** What the theme engine writes on <html> (or a preview tile) when the look changes. */
export const THEME_ATTRIBUTES = ["class", "style", "data-theme", "data-skin", "data-palette"];

const cache = new Map<string, string>();
let pixel: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour → `rgba(r,g,b,a)` (cached). Leaves it unchanged where there is no 2D canvas. */
export function toRgba(color: string): string {
  const hit = cache.get(color);
  if (hit) return hit;
  if (pixel === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    pixel = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!pixel) return color;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "#000";
  pixel.fillStyle = color;
  pixel.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 255] = pixel.getImageData(0, 0, 1, 1).data;
  const rgba = `rgba(${r},${g},${b},${Math.round((a / 255) * 1000) / 1000})`;
  if (cache.size > 512) cache.clear();
  cache.set(color, rgba);
  return rgba;
}

const parts = (rgba: string) => (rgba.match(/[\d.]+/g) ?? []).map(Number);

/** `top` laid over `base`, at `alpha`: a glass style's canvas is see-through, a label's plate cannot be. */
function flatten(top: string, base: string, alpha = 1): string {
  const [r = 0, g = 0, b = 0, a = 1] = parts(top);
  const under = parts(base);
  const mix = (v: number, i: number) => Math.round(v * a + (under[i] ?? 255) * (1 - a));
  return `rgba(${mix(r, 0)},${mix(g, 1)},${mix(b, 2)},${alpha})`;
}

/** Reads the theme off `host` (an element inside the graph). */
export function readGraphTheme(host: HTMLElement): GraphTheme {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";
  host.appendChild(probe);
  const read = (value: string) => {
    probe.style.color = "";
    probe.style.color = value;
    return toRgba(getComputedStyle(probe).color);
  };
  try {
    probe.style.borderRadius = "var(--shape-md)";
    const radius = Number.parseFloat(getComputedStyle(probe).borderTopLeftRadius);
    probe.style.cssText += ";border-top:var(--chart-line-width) solid";
    const line = Number.parseFloat(getComputedStyle(probe).borderTopWidth);
    const ground = read("var(--surface-sunken)");
    const base = read("var(--background)");
    return {
      series: Array.from({ length: 5 }, (_, i) => read(`var(--chart-${i + 1})`)),
      categories: Array.from({ length: 8 }, (_, i) => read(`var(${categorySlot(i)})`)),
      other: read("var(--cat-other)"),
      node: read("var(--text-subtle)"),
      edge: read("color-mix(in oklab, var(--text-subtle) 45%, transparent)"),
      edgeActive: read("var(--text-muted)"),
      label: read("var(--text)"),
      labelMuted: read("var(--text-muted)"),
      labelPlate: flatten(ground, base, 0.88),
      halo: read("var(--surface-overlay)"),
      haloBorder: read("var(--line)"),
      haloShadow: read("color-mix(in oklab, var(--text) 12%, transparent)"),
      accent: read("var(--primary)"),
      ground: flatten(ground, base),
      font: getComputedStyle(host).fontFamily || FALLBACK_THEME.font,
      radius: Number.isFinite(radius) ? radius : FALLBACK_THEME.radius,
      // A network has hundreds of lines where a chart has three: the style's weight is felt, not copied.
      weight: Number.isFinite(line) && line > 0 ? Math.min(1.75, Math.max(0.8, Math.sqrt(line / 2))) : 1,
    };
  } finally {
    probe.remove();
  }
}

/** Calls `onChange` when the mode, style or palette changes on <html> or on an ancestor of `host`. */
export function watchGraphTheme(host: HTMLElement, onChange: () => void): () => void {
  const root = host.ownerDocument.documentElement;
  // Two observers: a second `observe()` of the same node on one observer replaces the first's options.
  const page = new MutationObserver(onChange);
  page.observe(root, { attributes: true, attributeFilter: THEME_ATTRIBUTES });
  // A preview tile wears its own style on any ancestor.
  const tiles = new MutationObserver(onChange);
  tiles.observe(root, { attributes: true, subtree: true, attributeFilter: ["data-skin", "data-palette"] });
  // The scope it sits in may also change mode, or a role alone (`class`, `style`).
  const scope = host.closest("[data-skin]");
  if (scope && scope !== root) page.observe(scope, { attributes: true, attributeFilter: THEME_ATTRIBUTES });
  return () => {
    page.disconnect();
    tiles.disconnect();
  };
}
