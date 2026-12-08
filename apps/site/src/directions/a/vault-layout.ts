/**
 * Where everything stands in the vault. Pure numbers, shared by the DOM page
 * (scroll → aisle readout) and the WebGL scene (slab matrices, camera path),
 * so the two can never disagree.
 */
import { ENTRIES, type Entry, FAMILIES, isComponent } from "../../catalog";

export const SLAB_W = 1.6;
export const SLAB_H = 1.0;

export interface Slab {
  readonly key: string;
  readonly kind: "aisle" | "item";
  readonly title: string;
  readonly caption: string;
  readonly family: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ry: number;
  readonly rz: number;
  readonly scale: number;
}

export interface Aisle {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  readonly items: readonly Entry[];
  /** Camera z where the aisle starts and ends. */
  readonly z0: number;
  readonly z1: number;
}

export interface Vault {
  readonly slabs: readonly Slab[];
  readonly aisles: readonly Aisle[];
  readonly camStart: number;
  readonly camEnd: number;
}

/** What the showcase calls a component: an installable UI item or template. */
export const isShowcased = (e: Entry) => isComponent(e) && (e.type === "registry:ui" || e.type === "registry:block");

export const SHOWCASED = ENTRIES.filter(isShowcased);

export const AISLES_SOURCE = FAMILIES.map((f) => ({
  ...f,
  items: SHOWCASED.filter((e) => e.family === f.id),
})).filter((f) => f.items.length > 0);

/** A tiny deterministic noise so the layout is the same on every visit. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const STEP = 1.45;
const GAP = 3.5;

export function buildVault(compact: boolean): Vault {
  const perAisle = compact ? 9 : Number.POSITIVE_INFINITY;
  const wall = compact ? 1.45 : 2.8;
  const slabs: Slab[] = [];
  const aisles: Aisle[] = [];
  let z = 0;
  let n = 0;
  for (const f of AISLES_SOURCE) {
    const z0 = z;
    slabs.push({
      key: `aisle:${f.id}`,
      kind: "aisle",
      title: f.name,
      caption: `${f.items.length} components`,
      family: f.id,
      x: 0,
      y: compact ? 1.55 : 1.85,
      z: z - 1.2,
      ry: 0,
      rz: 0,
      scale: compact ? 1.05 : 1.45,
    });
    const shown = f.items.slice(0, perAisle);
    shown.forEach((e, k) => {
      const col = Math.floor(k / 6);
      const j = k % 6;
      const side = j < 3 ? -1 : 1;
      const row = j % 3;
      const r1 = hash(++n);
      const r2 = hash(n + 0.5);
      slabs.push({
        key: e.name,
        kind: "item",
        title: e.title ?? e.name,
        caption: `@bibz/${e.name}`,
        family: f.id,
        x: side * (wall + r1 * 0.35),
        y: (row - 1) * 1.22 + (r2 - 0.5) * 0.18,
        z: z - 2.6 - col * STEP - (side > 0 ? STEP / 2 : 0),
        ry: -side * (0.62 + (r1 - 0.5) * 0.12),
        rz: (r2 - 0.5) * 0.05,
        scale: 1,
      });
    });
    z = z - 2.6 - Math.ceil(shown.length / 6) * STEP;
    aisles.push({ id: f.id, name: f.name, blurb: f.blurb, items: f.items, z0, z1: z });
    z -= GAP;
  }
  const last = aisles.at(-1);
  return { slabs, aisles, camStart: 7, camEnd: (last?.z0 ?? 0) + 1.5 };
}

/** Camera z for a scroll progress in [0, 1]. */
export const cameraZ = (v: Vault, p: number) => v.camStart + (v.camEnd - v.camStart) * p;

/** The aisle the camera is in (or approaching), by index. */
export function aisleAt(v: Vault, camZ: number): number {
  // The camera "reads" a few units ahead of itself.
  const look = camZ - 6;
  for (let i = v.aisles.length - 1; i >= 0; i--) if (look <= v.aisles[i]!.z0 + 1) return i;
  return 0;
}
