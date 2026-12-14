// Small canvas helpers for the hard parts drawn over and under the goo, and the colours they use.
import type { PersonaPaletteName } from "../palette";

export type Ctx = CanvasRenderingContext2D;

/** The persona's palette as CSS colours, tinted by the mood. */
export type Inks = Record<PersonaPaletteName, string>;

/** What every vector part gets: the context, the colours, the time, and device pixels per unit. */
export interface Pen {
  ctx: Ctx;
  c: Inks;
  t: number;
  k: number;
  /** Small sizes drop the fine details. */
  small: boolean;
}

export function disc(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function ring(ctx: Ctx, x: number, y: number, rx: number, ry: number, stroke: string, lw: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

/** A closed polygon through `pts` (x0, y0, x1, y1…). */
export function poly(ctx: Ctx, pts: readonly number[], fill: string): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i] as number, pts[i + 1] as number);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** An open stroke through `pts`, round caps. */
export function line(ctx: Ctx, pts: readonly number[], stroke: string, lw: number): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i] as number, pts[i + 1] as number);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A quadratic curve from a through the control point to b. */
export function curve(
  ctx: Ctx,
  ax: number,
  ay: number,
  qx: number,
  qy: number,
  bx: number,
  by: number,
  stroke: string,
  lw: number,
): void {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(qx, qy, bx, by);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.stroke();
}

export function star(ctx: Ctx, x: number, y: number, r: number, fill: string, points = 5, inner = 0.45): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 === 0 ? r : r * inner;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function heart(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.8, y - r * 1.5, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A wet streak of light on a hard prop. */
export function gloss(ctx: Ctx, x: number, y: number, w: number, h: number, rot = -0.5): void {
  ctx.save();
  ctx.globalAlpha *= 0.55;
  oval(ctx, x, y, w, h, "#fff", rot);
  ctx.restore();
}

/** Goo climbing on a prop: a few dark glossy fingers reaching up from (x, y) over `w` units. */
export function climb(pen: Pen, x: number, y: number, w: number, reach = 4): void {
  if (pen.small) return;
  const { ctx, c, t } = pen;
  for (let i = 0; i < 3; i += 1) {
    const fx = x + (i - 1) * w * 0.36;
    const h = reach * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.2 + x));
    ctx.beginPath();
    ctx.moveTo(fx - w * 0.2, y + 0.6);
    ctx.quadraticCurveTo(fx - w * 0.07, y - h * 0.4, fx, y - h);
    ctx.quadraticCurveTo(fx + w * 0.07, y - h * 0.4, fx + w * 0.2, y + 0.6);
    ctx.fillStyle = c["main-deep"];
    ctx.fill();
    gloss(ctx, fx - 0.3, y - h * 0.55, 0.35, h * 0.22, 0);
  }
}
