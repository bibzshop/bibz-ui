/** Value fields (0…1 per cell), CPU version: a faithful copy of the shader's fields. */
import { clamp01, fbm, hash, smoothstep } from "@/registry/fx/lib/dither-kit/core";
import { ditherTokens } from "@/registry/fx/lib/dither-kit/tokens";

export type DitherMode = "ambient" | "embers" | "scan" | "noise";

/** A rectangle (CSS px) where the field fades out (e.g. behind the content). */
export interface DitherZone {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface FieldParams {
  mode: DitherMode;
  width: number;
  height: number;
  time: number;
  activity: number;
  attention?: number;
  zone: DitherZone | null;
  /** Share of the field kept inside the zone (0 by default). */
  zoneFloor?: number;
}

/** The "work" weight derived from activity (0–1): embers rise faster. */
export function workWeight(activity: number): number {
  const { workFrom, workTo } = ditherTokens.embers;
  return smoothstep(workFrom, workTo, activity);
}

function ambient(x: number, y: number, col: number, row: number, p: FieldParams): number {
  const W = p.width;
  const H = p.height;
  const t = p.time;
  const act = clamp01(p.activity);
  const work = workWeight(act);
  const attn = clamp01(p.attention ?? 0);
  const idle = Math.max(0, 1 - work - attn);
  const z = p.zone;

  const reach = H * (0.12 + 0.1 * act + 0.05 * work);
  const bottom = Math.exp(-(H - y) / reach);
  // The BOX's edges only: the halo does not ring the spared zone.
  const dSide = Math.min(x, W - x);
  const side = Math.exp(-dSide / 44) * 0.5;
  const top = Math.exp(-y / 30) * 0.14;
  const edge = 1 - (1 - bottom) * (1 - side) * (1 - top);

  let zm = 1;
  if (z) {
    const qx = Math.max(z.x0 - x, x - z.x1);
    const qy = Math.max(z.y0 - y, y - z.y1);
    const sd = qx > 0 || qy > 0 ? Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) : Math.max(qx, qy);
    const floor = p.zoneFloor ?? 0;
    zm = floor + (1 - floor) * smoothstep(0, 22, sd);
  }
  if (edge * zm < 0.004) return 0;

  const rise = 0.05 + 0.32 * work + 0.18 * act;
  const n = fbm(x / 110, y / 80 + t * rise, t * 0.05);
  const emb = smoothstep(0.4, 0.8, n);
  let v = edge * (0.12 + 0.78 * emb);

  const breath = 0.8 + 0.2 * Math.sin(t * 0.9);
  const pulse = 0.5 + 0.5 * Math.sin(t * ditherTokens.ambient.pulseRate);
  v *= (idle * breath + work + attn * (0.75 + 0.5 * pulse)) * (1 + 0.6 * act);

  const rate = 0.002 + 0.03 * act + 0.01 * work;
  const stepT = Math.floor(t * (5 + 9 * work + 6 * act));
  if (hash(col, row + stepT, 7) > 1 - rate) v += (0.45 + 0.4 * act) * Math.sqrt(edge);

  const dEdge = Math.min(x, W - x, y, H - y);
  v += attn * pulse * Math.exp(-dEdge / 18) * 0.4;
  return Math.max(0, v * zm - 0.02);
}

function embers(u: number, v: number, aspect: number, col: number, row: number, t: number): number {
  const n = fbm(u * aspect * 3.2, v * 3.2 + t * 0.32, t * 0.07);
  const bottom = v ** 1.4;
  let r = bottom * (0.15 + 0.95 * smoothstep(0.4, 0.8, n));
  if (hash(col, row + Math.floor(t * 9), 11) > 0.992) r += 0.55 * (0.3 + bottom);
  return r;
}

function scan(u: number, v: number, col: number, row: number, t: number): number {
  const phase = ((t * 0.32) % 1.5) - 0.25;
  const d = u - phase;
  const band = d < 0 ? Math.exp(d * 5.5) : Math.exp(-d * 38);
  const m = 0.55 + 0.45 * Math.sin(v * 12 + t * 2);
  const grain = hash(col, row, Math.floor(t * 6)) > 0.985 ? 0.3 : 0;
  return band * m + grain + 0.05;
}

function noiseField(u: number, v: number, aspect: number, col: number, row: number, t: number): number {
  const n = fbm(u * aspect * 4, v * 4, t * 0.15);
  const tw = hash(col, row, Math.floor(t * 10)) > 0.99 ? 0.35 : 0;
  return smoothstep(0.38, 0.85, n) * 0.9 + tw;
}

/** The field's value for cell (col, row) of side `cell` (CSS px). */
export function fieldValue(p: FieldParams, col: number, row: number, cell: number): number {
  const x = (col + 0.5) * cell;
  const y = (row + 0.5) * cell;
  const u = x / p.width;
  const v = y / p.height;
  const aspect = p.width / Math.max(p.height, 1);
  switch (p.mode) {
    case "ambient":
      return ambient(x, y, col, row, p);
    case "embers":
      return embers(u, v, aspect, col, row, p.time);
    case "scan":
      return scan(u, v, col, row, p.time);
    case "noise":
      return noiseField(u, v, aspect, col, row, p.time);
  }
}
