/**
 * What the 3D items share: WebGL detection, the active style's colours as
 * three.js wants them, and a studio environment generated on the GPU (no
 * HDR file, no network). A role is resolved where the scene sits, so a
 * preview tile with its own style or palette applies: a hidden probe takes
 * `color: var(<role>)`, the browser computes it (oklch, color-mix…), and one
 * pixel of a 2D canvas turns it into `rgb()`, which `THREE.Color` parses.
 */
import { PMREMGenerator, type Texture, type WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

let webgl: boolean | undefined;

/** WebGL 2 is there (false in a test DOM, a sandbox without GPU, or a blocked context). Cached. */
export function hasWebGL2(): boolean {
  if (webgl !== undefined) return webgl;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    webgl = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

export interface SceneTheme {
  /** Behind the scene. */
  background: string;
  /** Bed grid: minor lines, major lines, the plate's outline and fill. */
  gridMinor: string;
  gridMajor: string;
  plate: string;
  plateFill: string;
  /** Build volume wireframe and the bounding box. */
  frame: string;
  /** Dimension lines. */
  measure: string;
  /** Selection and highlight. */
  accent: string;
}

export const FALLBACK_SCENE_THEME: SceneTheme = {
  background: "rgb(244,244,245)",
  gridMinor: "rgb(228,228,231)",
  gridMajor: "rgb(212,212,216)",
  plate: "rgb(161,161,170)",
  plateFill: "rgb(250,250,250)",
  frame: "rgb(161,161,170)",
  measure: "rgb(113,113,122)",
  accent: "rgb(37,99,235)",
};

/** What the theme engine writes on <html> (or a preview tile) when the look changes. */
const THEME_ATTRIBUTES = ["class", "style", "data-theme", "data-skin", "data-palette"];

const cache = new Map<string, [number, number, number, number]>();
let pixel: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour → `[r, g, b, a]` (0–255, alpha 0–1), cached. `null` where there is no 2D canvas. */
export function toRgba(color: string): [number, number, number, number] | null {
  const hit = cache.get(color);
  if (hit) return hit;
  if (pixel === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    pixel = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!pixel) return null;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "#000";
  pixel.fillStyle = color;
  pixel.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 255] = pixel.getImageData(0, 0, 1, 1).data;
  const rgba: [number, number, number, number] = [r, g, b, a / 255];
  if (cache.size > 256) cache.clear();
  cache.set(color, rgba);
  return rgba;
}

/**
 * Resolves CSS colours (`var(--line)`, `color-mix(…)`) where `host` sits, as
 * opaque `rgb()`: a translucent role is laid over `over` (resolved first), as
 * the page would show it.
 */
export function resolveColors<K extends string>(
  host: HTMLElement,
  colors: Record<K, string>,
  over = "var(--background)",
): Record<K, string> {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";
  host.appendChild(probe);
  const read = (value: string) => {
    probe.style.color = "";
    probe.style.color = value;
    const computed = getComputedStyle(probe).color;
    return { computed, rgba: toRgba(computed) };
  };
  try {
    const base = read(over).rgba ?? [255, 255, 255, 1];
    const out = {} as Record<K, string>;
    for (const key of Object.keys(colors) as K[]) {
      const { computed, rgba } = read(colors[key]);
      if (!rgba) {
        out[key] = computed;
        continue;
      }
      const [r, g, b, a] = rgba;
      const mix = (c: number, i: 0 | 1 | 2) => Math.round(c * a + base[i] * (1 - a));
      out[key] = `rgb(${mix(r, 0)},${mix(g, 1)},${mix(b, 2)})`;
    }
    return out;
  } finally {
    probe.remove();
  }
}

/** Reads the scene's colours off `host` (an element where the scene sits). */
export function readSceneTheme(host: HTMLElement): SceneTheme {
  return resolveColors(
    host,
    {
      background: "var(--surface-sunken)",
      gridMinor: "color-mix(in oklab, var(--line-subtle) 70%, transparent)",
      gridMajor: "var(--line)",
      plate: "var(--line-strong)",
      plateFill: "color-mix(in oklab, var(--surface-raised) 60%, transparent)",
      frame: "var(--line-strong)",
      measure: "var(--text-muted)",
      accent: "var(--primary)",
    },
    "var(--surface-sunken)",
  );
}

/** Calls `onChange` when the mode, style or palette changes on <html> or on an ancestor of `host`. */
export function watchSceneTheme(host: HTMLElement, onChange: () => void): () => void {
  const root = host.ownerDocument.documentElement;
  const page = new MutationObserver(onChange);
  page.observe(root, { attributes: true, attributeFilter: THEME_ATTRIBUTES });
  const tiles = new MutationObserver(onChange);
  tiles.observe(root, { attributes: true, subtree: true, attributeFilter: ["data-skin", "data-palette"] });
  return () => {
    page.disconnect();
    tiles.disconnect();
  };
}

/** A soft studio light for physical materials, prefiltered once per renderer. Dispose the texture when done. */
export function createStudioEnvironment(renderer: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const texture = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  return texture;
}
