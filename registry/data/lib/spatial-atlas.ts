/**
 * Dynamic Canvas2D texture atlas shared by WebGL2 spatial views
 * (`constellation-grid` and `flex-carousel`).
 *
 * Packs tile images (or crisp synthesized typography cards when an item has no
 * image) into a single power-of-two atlas canvas so hundreds of tiles draw in
 * one instanced WebGL2 call.
 */

export interface AtlasTileSource {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly image?: string;
  readonly badge?: string;
}

export interface AtlasInfo {
  readonly canvas: HTMLCanvasElement;
  readonly cols: number;
  readonly rows: number;
  readonly cellW: number;
  readonly cellH: number;
  readonly count: number;
}

const MAX_ATLAS_SIZE = 2048;

function drawFallbackCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  item: AtlasTileSource,
  index: number,
) {
  const hue = (index * 47 + 210) % 360;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, `hsl(${hue} 42% 24%)`);
  grad.addColorStop(1, `hsl(${(hue + 38) % 360} 36% 12%)`);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);

  if (item.badge) {
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x + 14, y + 14, Math.min(w - 28, item.badge.length * 7 + 16), 20);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText(item.badge.slice(0, 16), x + 22, y + 28);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 16px ui-sans-serif, system-ui, sans-serif";
  const words = item.title.split(" ");
  let line = "";
  let lineY = y + h - 54;
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 28 && line) {
      ctx.fillText(line, x + 14, lineY);
      line = word;
      lineY += 20;
      lines += 1;
      if (lines >= 2) break;
    } else {
      line = test;
    }
  }
  if (line && lines < 2) ctx.fillText(line, x + 14, lineY);

  if (item.subtitle) {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "400 11px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(item.subtitle.slice(0, 26), x + 14, y + h - 16);
  }
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tr = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ir > tr) {
    sw = img.naturalHeight * tr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / tr;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Creates a texture atlas immediately populated with rich fallback cards and
 * asynchronously paints loaded images into their slots, firing `onUpdate`.
 */
export function createTileAtlas(
  items: readonly AtlasTileSource[],
  onUpdate: () => void,
  cellAspect = 0.73,
): { info: AtlasInfo; dispose: () => void } {
  const count = Math.max(1, items.length);
  const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
  const rows = Math.max(1, Math.ceil(count / cols));

  const maxW = Math.floor(MAX_ATLAS_SIZE / cols);
  const maxH = Math.floor(MAX_ATLAS_SIZE / rows);
  let cellW = Math.min(256, maxW);
  let cellH = Math.round(cellW / cellAspect);
  if (cellH > maxH) {
    cellH = Math.min(340, maxH);
    cellW = Math.round(cellH * cellAspect);
  }
  cellW = Math.max(48, cellW);
  cellH = Math.max(64, cellH);

  const canvas = document.createElement("canvas");
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#111318";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < items.length; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      drawFallbackCard(ctx, col * cellW, row * cellH, cellW, cellH, items[i]!, i);
    }
  }

  let disposed = false;
  const images: HTMLImageElement[] = [];

  if (ctx && typeof Image !== "undefined") {
    for (let i = 0; i < items.length; i += 1) {
      const src = items[i]?.image;
      if (!src) continue;
      const img = new Image();
      img.crossOrigin = "anonymous";
      const idx = i;
      img.onload = () => {
        if (disposed) return;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        try {
          drawCover(ctx, img, col * cellW, row * cellH, cellW, cellH);
          onUpdate();
        } catch {
          // Ignore tainted canvas errors and keep fallback card.
        }
      };
      img.src = src;
      images.push(img);
    }
  }

  return {
    info: { canvas, cols, rows, cellW, cellH, count: items.length },
    dispose: () => {
      disposed = true;
      for (const img of images) {
        img.onload = null;
        img.onerror = null;
      }
    },
  };
}
