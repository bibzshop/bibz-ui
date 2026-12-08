/**
 * Canvas 2D fallback: the same field, Bayer 8×8 and palette as the shader. Used
 * when WebGL2 is missing or the context is lost; the cell is a little wider to
 * stay light.
 */
import { levelColor, rgbaToCss } from "@/registry/fx/lib/dither-kit/colors";
import { asciiGlyph, ditherLevel, patternRadius } from "@/registry/fx/lib/dither-kit/core";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import type { DitherBackend, DitherFrame } from "./backend";
import { fieldValue } from "./fields";

/** Creates the 2D renderer, or `null` when the canvas has no 2D context. */
export function createCanvas2dBackend(canvas: HTMLCanvasElement): DitherBackend | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let dpr = 1;
  let cssW = 0;
  let cssH = 0;

  return {
    kind: "canvas2d",
    resize(w, h, ratio) {
      dpr = ratio;
      cssW = w;
      cssH = h;
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
    },
    clear() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    draw(frame: DitherFrame) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const { cell, levels } = frame;
      if (cell < 1 || cssW < 1 || cssH < 1) return;
      const cols = Math.ceil(cssW / cell);
      const rows = Math.ceil(cssH / cell);
      const { pattern } = frame;
      // Marks per level: [cx, cy, radius, …], filled in one path per level.
      const dots: number[][] = Array.from({ length: levels }, () => []);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = fieldValue(frame, c, r, cell) * frame.gain;
          const level = ditherLevel(v, c, r, levels, 8);
          if (level === 0) continue;
          dots[level - 1]?.push((c + 0.5) * cell, (r + 0.5) * cell, patternRadius(pattern, level, levels) * cell);
        }
      }
      if (pattern === "ascii") {
        ctx.font = `${cell * T.pattern.asciiFontScale}px ${T.pattern.asciiFont}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
      }
      dots.forEach((list, i) => {
        if (list.length === 0) return;
        const color = rgbaToCss(levelColor(frame.ink, frame.hot, (i + 1) / levels));
        ctx.fillStyle = color;
        if (pattern === "ascii") {
          const glyph = asciiGlyph(i + 1, levels);
          for (let k = 0; k < list.length; k += 3) ctx.fillText(glyph, list[k] ?? 0, list[k + 1] ?? 0);
          return;
        }
        ctx.beginPath();
        for (let k = 0; k < list.length; k += 3) {
          const cx = list[k] ?? 0;
          const cy = list[k + 1] ?? 0;
          const rad = list[k + 2] ?? 0;
          if (pattern === "dots") {
            ctx.moveTo(cx + rad, cy);
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          } else if (pattern === "squares") {
            ctx.rect(cx - rad, cy - rad, rad * 2, rad * 2);
          } else {
            const arm = rad * T.pattern.crossThickness;
            ctx.rect(cx - rad, cy - arm, rad * 2, arm * 2);
            ctx.rect(cx - arm, cy - rad, arm * 2, rad * 2);
          }
        }
        ctx.fill();
      });
    },
    dispose() {},
  };
}
