// CSS colour to sRGB, with no colour library: the browser resolves the value (custom properties,
// `color-mix()`, `oklch()`, `currentColor`) on a probe inside the host, then a 1×1 canvas turns
// the computed string into sRGB. Without a canvas (tests), only `rgb()`/`rgba()` text is read.
// Replaces Maestro's effects/colors.ts (packages/ui/src/effects/colors.ts), Leo's own code.

/** sRGB 0…1, alpha 0…1. */
export type Rgba = readonly [number, number, number, number];

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const RGB_RE = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/i;

function fromRgbText(text: string): Rgba | null {
  const m = RGB_RE.exec(text.trim());
  if (!m) return null;
  const alpha = m[4] === undefined ? 1 : Number(m[4]) / (m[5] ? 100 : 1);
  return [clamp01(Number(m[1]) / 255), clamp01(Number(m[2]) / 255), clamp01(Number(m[3]) / 255), clamp01(alpha)];
}

/** `#rrggbb` only: the mascot's own presets. */
export function hexToRgba(hex: string): Rgba {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
}

let pixel: CanvasRenderingContext2D | null | undefined;

function pixelContext(doc: Document): CanvasRenderingContext2D | null {
  if (pixel !== undefined) return pixel;
  try {
    const canvas = doc.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    pixel = canvas.getContext("2d", { willReadFrequently: true });
  } catch {
    pixel = null;
  }
  return pixel;
}

function fromCanvas(text: string, doc: Document): Rgba | null {
  const ctx = pixelContext(doc);
  if (!ctx || typeof ctx.getImageData !== "function") return null;
  try {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = text;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const a = (d[3] ?? 0) / 255;
    if (a === 0) return [0, 0, 0, 0];
    return [(d[0] ?? 0) / 255, (d[1] ?? 0) / 255, (d[2] ?? 0) / 255, a];
  } catch {
    return null;
  }
}

/** A CSS colour as sRGB, resolved where `host` sits (so custom properties inherit). */
export function parseCssColor(value: string, host?: Element): Rgba | null {
  const text = value.trim();
  if (!text) return null;
  const direct = fromRgbText(text);
  if (direct) return direct;
  if (!host) return null;
  const doc = host.ownerDocument;
  let computed = "";
  try {
    const probe = doc.createElement("span");
    probe.style.color = text;
    if (!probe.style.color) return null;
    probe.style.display = "none";
    host.appendChild(probe);
    computed = doc.defaultView?.getComputedStyle(probe).color ?? "";
    probe.remove();
  } catch {
    return null;
  }
  if (!computed) return null;
  return fromRgbText(computed) ?? fromCanvas(computed, doc);
}

export function rgbaToCss(c: Rgba, alpha = 1): string {
  const r = Math.round(c[0] * 255);
  const g = Math.round(c[1] * 255);
  const b = Math.round(c[2] * 255);
  return `rgb(${r} ${g} ${b} / ${clamp01(c[3] * alpha)})`;
}
