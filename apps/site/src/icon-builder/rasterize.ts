/**
 * Rasterizes any rendered Bibz UI SVG icon onto an offscreen supersampled canvas
 * and extracts a normalized per-cell alpha matrix so dragging the threshold slider
 * converts vector icons into crisp pixel / dot-matrix grids at 60fps.
 */

import type { GridSize } from "./types";

const SUPERSAMPLE = 6;

/**
 * Sample an SVG DOM element into a Float32Array of length `size * size` where each
 * entry is the averaged opacity coverage [0..1] for that grid cell.
 */
export async function sampleSvgAlphaMatrix(
  svgEl: SVGSVGElement,
  size: GridSize,
  paddingCells = 1,
): Promise<Float32Array> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const pxSize = size * SUPERSAMPLE;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(pxSize));
  clone.setAttribute("height", String(pxSize));
  // Ensure currentColor resolves to solid black when drawn to an isolated image
  clone.style.color = "#000000";
  if (!clone.getAttribute("viewBox")) {
    clone.setAttribute("viewBox", "0 0 24 24");
  }

  const serialized = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not rasterize icon SVG"));
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return new Float32Array(size * size);

    ctx.clearRect(0, 0, pxSize, pxSize);
    const padPx = Math.min(Math.floor(pxSize * 0.25), Math.max(0, paddingCells) * SUPERSAMPLE);
    const drawSize = pxSize - padPx * 2;
    ctx.drawImage(img, padPx, padPx, drawSize, drawSize);

    const { data } = ctx.getImageData(0, 0, pxSize, pxSize);
    const matrix = new Float32Array(size * size);
    const samplesPerCell = SUPERSAMPLE * SUPERSAMPLE;

    for (let gy = 0; gy < size; gy++) {
      for (let gx = 0; gx < size; gx++) {
        let alphaSum = 0;
        let maxAlpha = 0;
        const startY = gy * SUPERSAMPLE;
        const startX = gx * SUPERSAMPLE;
        for (let sy = 0; sy < SUPERSAMPLE; sy++) {
          for (let sx = 0; sx < SUPERSAMPLE; sx++) {
            const idx = ((startY + sy) * pxSize + (startX + sx)) * 4 + 3;
            const a = (data[idx] ?? 0) / 255;
            alphaSum += a;
            if (a > maxAlpha) maxAlpha = a;
          }
        }
        // Blend mean coverage with peak coverage so crisp thin 1.5px strokes survive well
        const mean = alphaSum / samplesPerCell;
        matrix[gy * size + gx] = mean * 0.65 + maxAlpha * 0.35;
      }
    }

    return matrix;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Convert a cached alpha matrix into a boolean grid using the live threshold slider. */
export function thresholdAlphaMatrix(matrix: Float32Array, threshold: number, invert = false): boolean[] {
  const out = new Array<boolean>(matrix.length);
  for (let i = 0; i < matrix.length; i++) {
    const on = (matrix[i] ?? 0) >= threshold;
    out[i] = invert ? !on : on;
  }
  return out;
}
