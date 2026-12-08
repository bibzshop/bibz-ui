/**
 * The faces of the slabs, drawn once into one canvas (a texture atlas): a
 * caption, the component's name in the style's display face, and a schematic
 * of what the component looks like. Ink is drawn in red, the accent in green;
 * the face shader recolours both from the theme, so a palette or light/dark
 * change never redraws the atlas — only a font change does.
 */
import type { Slab } from "./vault-layout";

export const CELL_W = 320;
export const CELL_H = 200;

export interface Atlas {
  readonly canvas: HTMLCanvasElement;
  readonly cols: number;
  readonly rows: number;
}

const INK = "rgb(255,0,0)";
const ACCENT = "rgb(0,255,0)";

type Ctx = CanvasRenderingContext2D;

function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** A few strokes that say what the component is, picked by its name. */
function schematic(c: Ctx, name: string, family: string, x: number, y: number, w: number, h: number) {
  c.lineWidth = 3;
  c.strokeStyle = INK;
  c.fillStyle = ACCENT;
  const has = (...k: string[]) => k.some((s) => name.includes(s));
  const cy = y + h / 2;
  if (has("switch", "toggle-chip")) {
    rrect(c, x, cy - 16, 64, 32, 16);
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(x + 48, cy, 11, 0, Math.PI * 2);
    c.fill();
  } else if (has("checkbox", "radio")) {
    for (let i = 0; i < 3; i++) {
      const bx = x + i * 46;
      if (name.includes("radio")) {
        c.beginPath();
        c.arc(bx + 14, cy, 13, 0, Math.PI * 2);
        c.stroke();
      } else {
        rrect(c, bx, cy - 13, 26, 26, 5);
        c.stroke();
      }
      if (i === 1) {
        c.beginPath();
        c.arc(bx + 14 - (name.includes("radio") ? 0 : 1), cy, 7, 0, Math.PI * 2);
        c.fill();
      }
    }
  } else if (has("slider", "progress", "gauge", "skeleton", "loader", "shimmer", "spinner")) {
    rrect(c, x, cy - 4, w, 8, 4);
    c.stroke();
    rrect(c, x, cy - 4, w * 0.62, 8, 4);
    c.fill();
    if (name.includes("slider")) {
      c.fillStyle = INK;
      c.beginPath();
      c.arc(x + w * 0.62, cy, 12, 0, Math.PI * 2);
      c.fill();
    }
  } else if (
    has("tabs", "segmented", "toggle-group", "menubar", "navigation", "breadcrumb", "pagination", "stepper", "nav")
  ) {
    const n = 4;
    const sw = (w - (n - 1) * 8) / n;
    for (let i = 0; i < n; i++) {
      rrect(c, x + i * (sw + 8), cy - 14, sw, 28, 6);
      if (i === 1) c.fill();
      else c.stroke();
    }
  } else if (has("button", "actions", "suggestion", "kbd", "badge", "toggle")) {
    rrect(c, x, cy - 18, 112, 36, 18);
    c.fill();
    rrect(c, x + 124, cy - 18, 80, 36, 18);
    c.stroke();
  } else if (has("input", "field", "textarea", "select", "command", "prompt", "otp", "picker", "form", "label")) {
    rrect(c, x, cy - 20, w, 40, 8);
    c.stroke();
    c.fillStyle = ACCENT;
    c.fillRect(x + 16, cy - 10, 3, 20);
    c.fillStyle = INK;
    c.globalAlpha = 0.45;
    c.fillRect(x + 28, cy - 3, w * 0.4, 6);
    c.globalAlpha = 1;
  } else if (has("avatar")) {
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(x + 18 + i * 26, cy, 18, 0, Math.PI * 2);
      if (i === 0) c.fill();
      else c.stroke();
    }
  } else if (has("table", "calendar", "kanban", "gantt", "dashboard", "grid", "weekday", "resizable")) {
    const cols = 5;
    const rows = 3;
    const cw = w / cols;
    const ch = h / rows;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const fill = family === "gantt" ? i >= j && i <= j + 2 : (i + j * 2) % 7 === 3;
        rrect(c, x + i * cw + 2, y + j * ch + 2, cw - 4, ch - 4, 3);
        if (fill) c.fill();
        else c.stroke();
      }
  } else if (has("chart")) {
    const bars = [0.4, 0.7, 0.5, 0.9, 0.6, 0.8];
    const bw = w / bars.length;
    bars.forEach((b, i) => {
      c.fillStyle = i === 3 ? ACCENT : INK;
      c.fillRect(x + i * bw + 4, y + h * (1 - b), bw - 8, h * b);
    });
  } else if (family === "ai" || has("message", "chat", "turn", "conversation", "reasoning", "thread")) {
    rrect(c, x, y + 2, w * 0.62, 28, 12);
    c.stroke();
    rrect(c, x + w * 0.3, y + h - 30, w * 0.7, 28, 12);
    c.fill();
  } else if (family === "fx" || has("dither", "ascii", "dot", "mesh", "glass", "effect")) {
    const step = 10;
    for (let i = 0; i * step < w; i++)
      for (let j = 0; j * step < h; j++) {
        const v = Math.sin(i * 0.5) + Math.cos(j * 0.7 + i * 0.2);
        if (v > 0.2) {
          c.fillStyle = v > 1.1 ? ACCENT : INK;
          c.fillRect(x + i * step, y + j * step, 5, 5);
        }
      }
  } else {
    // A panel: header line, two body lines, one accent action.
    rrect(c, x, y, w, h, 8);
    c.stroke();
    c.fillStyle = INK;
    c.fillRect(x + 14, y + 14, w * 0.45, 6);
    c.globalAlpha = 0.45;
    c.fillRect(x + 14, y + 30, w * 0.7, 4);
    c.globalAlpha = 1;
    c.fillStyle = ACCENT;
    rrect(c, x + w - 58, y + h - 24, 44, 14, 7);
    c.fill();
  }
}

function fitText(c: Ctx, text: string, max: number, size: number, family: string, weight: number) {
  let s = size;
  c.font = `${weight} ${s}px ${family}`;
  while (s > 12 && c.measureText(text).width > max) {
    s -= 2;
    c.font = `${weight} ${s}px ${family}`;
  }
}

export async function drawAtlas(slabs: readonly Slab[], display: string, body: string): Promise<Atlas> {
  const cols = Math.min(12, slabs.length);
  const rows = Math.ceil(slabs.length / cols);
  const canvas = document.createElement("canvas");
  canvas.width = cols * CELL_W;
  canvas.height = rows * CELL_H;
  try {
    await Promise.all([document.fonts.load(`600 40px ${display}`), document.fonts.load(`400 16px ${body}`)]);
  } catch {
    // Draw with whatever face is available.
  }
  const c = canvas.getContext("2d");
  if (!c) return { canvas, cols, rows };
  c.textBaseline = "alphabetic";
  slabs.forEach((s, i) => {
    const ox = (i % cols) * CELL_W;
    const oy = Math.floor(i / cols) * CELL_H;
    const pad = 22;
    c.save();
    c.beginPath();
    c.rect(ox, oy, CELL_W, CELL_H);
    c.clip();
    c.fillStyle = INK;
    if (s.kind === "aisle") {
      fitText(c, s.title, CELL_W - pad * 2, 54, display, 650);
      c.fillText(s.title, ox + pad, oy + 92);
      c.fillStyle = ACCENT;
      c.fillRect(ox + pad, oy + 112, 40, 6);
      c.fillStyle = INK;
      c.font = `500 20px ${body}`;
      c.fillText(s.caption, ox + pad, oy + CELL_H - pad - 4);
    } else {
      c.globalAlpha = 0.6;
      c.font = `400 15px ${body}`;
      c.fillText(s.caption, ox + pad, oy + pad + 12);
      c.globalAlpha = 1;
      fitText(c, s.title, CELL_W - pad * 2, 32, display, 600);
      c.fillText(s.title, ox + pad, oy + 76);
      schematic(c, s.key, s.family, ox + pad, oy + 104, CELL_W - pad * 2, CELL_H - 104 - pad);
    }
    c.restore();
  });
  return { canvas, cols, rows };
}
