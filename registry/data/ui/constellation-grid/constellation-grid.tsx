"use client";

/**
 * ConstellationGrid — spatial WebGL2 media/data explorer with continuous
 * morphing between an endless liquid-lens Constellation sheet and a 3D
 * Fibonacci Sphere.
 *
 * Zero external WebGL dependencies (raw WebGL2 + Canvas2D fallback). Features
 * velocity-reactive liquid stretch, edge liquid-glass chromatic dispersion,
 * focus parting, `lit` filter dimming, `spinTo` random draw, keyboard arrows,
 * and a sticky preview HUD.
 *
 * Props: `items`, `mode`, `defaultMode`, `onModeChange`, `selectedId`,
 * `onSelect`, `onHover`, `height`, `showControls`, `showRandomButton`,
 * `renderHud`, `effect`.
 */
import * as React from "react";

import { ArrowUpRight, Dices, Globe, Orbit } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { createTileAtlas } from "@/registry/data/lib/spatial-atlas";
import {
  CELL_H,
  CELL_W,
  blockCols,
  cellCenter,
  centreScale,
  easeInOutCubic,
  easeOutCubic,
  fibonacciSphere,
  lensFor,
  lensInverse,
  nearestCell,
  orbitForPoint,
  projectSheet,
  rotateOrbit,
  tileAt,
} from "./math";
import { type ConstellationWebgl, createConstellationWebgl, type InstancePayload } from "./webgl";

export type SpatialMode = "constellation" | "sphere";

export interface ConstellationItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly image?: string;
  readonly badge?: string;
  readonly meta?: string;
  /** True when item matches active filters; false dims it into the background. */
  readonly lit?: boolean;
}

export interface ConstellationGridHandle {
  /** Travel across the sheet or spin the sphere and land on `index`. */
  spinTo: (index: number) => Promise<void>;
  /** Smoothly center item `index`. */
  focusOn: (index: number) => Promise<void>;
  /** Trigger a random draw among lit items. */
  spinRandom: () => Promise<number | null>;
}

export interface ConstellationGridProps<T extends ConstellationItem = ConstellationItem>
  extends Omit<React.ComponentPropsWithoutRef<"div">, "onSelect"> {
  items: readonly T[];
  /** Controlled spatial mode (`"constellation"` | `"sphere"`). */
  mode?: SpatialMode;
  /** Uncontrolled starting mode. Default `"constellation"`. */
  defaultMode?: SpatialMode;
  onModeChange?: (mode: SpatialMode) => void;
  /** Currently opened / highlighted item id. */
  selectedId?: string | null;
  /** Fires when a user clicks the crest item or presses Enter. */
  onSelect?: (item: T, index: number) => void;
  onHover?: (item: T | null, index: number | null) => void;
  /** Stage height in px or CSS length. Default `540`. */
  height?: number | string;
  /** Show floating Constellation / Sphere morph pill. Default `true`. */
  showControls?: boolean;
  /** Show "Random" dice spin button. Default `true`. */
  showRandomButton?: boolean;
  /** Custom floating preview card at the bottom of the stage. */
  renderHud?: (item: T, ctx: { index: number; open: () => void }) => React.ReactNode;
  /** Material effect modifier (`"dither"` enables Bayer halftone on peripheral tiles). Default `"inherit"`. */
  effect?: EffectProp;
}

interface HitBox {
  x: number;
  y: number;
  hw: number;
  hh: number;
  z: number;
  index: number;
  col: number;
  row: number;
}

interface Glide {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  duration: number;
  ease: (t: number) => number;
  start: number;
  done?: () => void;
}

function readTokenRgb(el: HTMLElement | null, token: string, fallback: [number, number, number]): [number, number, number] {
  if (!el || typeof window === "undefined") return fallback;
  try {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext("2d");
    if (!ctx) return fallback;
    const raw = getComputedStyle(el).getPropertyValue(token).trim();
    if (!raw) return fallback;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [(d[0] ?? 0) / 255, (d[1] ?? 0) / 255, (d[2] ?? 0) / 255];
  } catch {
    return fallback;
  }
}

export const ConstellationGrid = React.forwardRef(function ConstellationGrid<
  T extends ConstellationItem = ConstellationItem,
>(
  {
    items,
    mode: controlledMode,
    defaultMode = "constellation",
    onModeChange,
    selectedId,
    onSelect,
    onHover,
    height = 540,
    showControls = true,
    showRandomButton = true,
    renderHud,
    effect = "inherit",
    className,
    style,
    ...props
  }: ConstellationGridProps<T>,
  ref: React.ForwardedRef<ConstellationGridHandle>,
) {
  const m = useMotionPreset();
  const resolvedEffect = useActiveEffect(effect);
  const isControlled = controlledMode !== undefined;
  const [internalMode, setInternalMode] = React.useState<SpatialMode>(defaultMode);
  const mode = isControlled ? controlledMode : internalMode;

  const setMode = React.useCallback(
    (next: SpatialMode) => {
      if (!isControlled) setInternalMode(next);
      onModeChange?.(next);
    },
    [isControlled, onModeChange],
  );

  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const webglRef = React.useRef<ConstellationWebgl | null>(null);
  const atlasRef = React.useRef<ReturnType<typeof createTileAtlas> | null>(null);
  const [usingFallback2d, setUsingFallback2d] = React.useState(false);

  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const [crestIdx, setCrestIdx] = React.useState<number | null>(items.length > 0 ? 0 : null);
  const [spinning, setSpinning] = React.useState(false);

  // Live animation state in refs so RAF runs at 60fps without React re-renders.
  const stateRef = React.useRef({
    offsetX: 0,
    offsetY: 0,
    velX: 0,
    velY: 0,
    theta: 0.25,
    phi: 0.14,
    orbitVelX: 0,
    orbitVelY: 0,
    morph: mode === "sphere" ? 1 : 0,
    targetMorph: mode === "sphere" ? 1 : 0,
    focusBlend: 0,
    dragging: false,
    lastWheel: 0,
    glide: null as Glide | null,
    orbitGlide: null as {
      fromT: number;
      fromP: number;
      toT: number;
      toP: number;
      duration: number;
      ease: (t: number) => number;
      start: number;
      done?: () => void;
    } | null,
    hits: [] as HitBox[],
    hoverIndex: null as number | null,
    crestIndex: items.length > 0 ? 0 : (null as number | null),
    dirty: true,
    sizeW: 800,
    sizeH: 520,
  });

  stateRef.current.targetMorph = mode === "sphere" ? 1 : 0;
  stateRef.current.dirty = true;

  const itemsRef = React.useRef(items);
  itemsRef.current = items;
  const selectedIdRef = React.useRef(selectedId);
  selectedIdRef.current = selectedId;
  const callbacksRef = React.useRef({ onSelect, onHover });
  callbacksRef.current = { onSelect, onHover };
  const effectRef = React.useRef(resolvedEffect);
  effectRef.current = resolvedEffect;
  const reducedRef = React.useRef(m.reduced);
  reducedRef.current = m.reduced;

  const sphereSlotCount = Math.max(42, items.length);
  const spherePoints = React.useMemo(() => fibonacciSphere(sphereSlotCount), [sphereSlotCount]);
  const spherePointsRef = React.useRef(spherePoints);
  spherePointsRef.current = spherePoints;

  const nearestCopy = React.useCallback((index: number): { x: number; y: number } => {
    const n = itemsRef.current.length;
    if (n <= 0) return { x: 0, y: 0 };
    const cols = blockCols(n);
    const rows = Math.max(1, Math.ceil(n / cols));
    const baseCol = index % cols;
    const baseRow = Math.floor(index / cols);
    const here = nearestCell(stateRef.current.offsetX, stateRef.current.offsetY);
    const k = Math.round((here.row - baseRow) / rows);
    const j = Math.round((here.col - baseCol) / cols);
    return cellCenter(baseCol + j * cols, baseRow + k * rows);
  }, []);

  const focusOn = React.useCallback(
    (index: number) =>
      new Promise<void>((resolve) => {
        const s = stateRef.current;
        const n = itemsRef.current.length;
        if (n <= 0 || index < 0 || index >= n) {
          resolve();
          return;
        }
        s.velX = 0;
        s.velY = 0;
        s.orbitVelX = 0;
        s.orbitVelY = 0;
        const target = nearestCopy(index);
        const pt = spherePointsRef.current[index] ?? { x: 0, y: 0, z: 1 };
        const orb = orbitForPoint(pt);
        if (reducedRef.current) {
          s.offsetX = target.x;
          s.offsetY = target.y;
          s.theta = orb.theta;
          s.phi = orb.phi;
          s.dirty = true;
          resolve();
          return;
        }
        const dur = 580;
        s.glide = {
          fromX: s.offsetX,
          fromY: s.offsetY,
          toX: target.x,
          toY: target.y,
          duration: dur,
          ease: easeInOutCubic,
          start: -1,
          done: s.targetMorph < 0.5 ? resolve : undefined,
        };
        s.orbitGlide = {
          fromT: s.theta,
          fromP: s.phi,
          toT: orb.theta,
          toP: orb.phi,
          duration: dur,
          ease: easeInOutCubic,
          start: -1,
          done: s.targetMorph >= 0.5 ? resolve : undefined,
        };
        s.dirty = true;
      }),
    [nearestCopy],
  );

  const spinTo = React.useCallback(
    (index: number) =>
      new Promise<void>((resolve) => {
        const s = stateRef.current;
        const n = itemsRef.current.length;
        if (n <= 0 || index < 0 || index >= n) {
          resolve();
          return;
        }
        s.velX = 0;
        s.velY = 0;
        s.orbitVelX = 0;
        s.orbitVelY = 0;
        const near = nearestCopy(index);
        const period = blockCols(n) * CELL_W;
        const pt = spherePointsRef.current[index] ?? { x: 0, y: 0, z: 1 };
        const orb = orbitForPoint(pt);

        if (reducedRef.current) {
          s.offsetX = near.x;
          s.offsetY = near.y;
          s.theta = orb.theta;
          s.phi = orb.phi;
          s.dirty = true;
          resolve();
          return;
        }

        s.glide = {
          fromX: s.offsetX,
          fromY: s.offsetY,
          toX: near.x + period,
          toY: near.y,
          duration: 1850,
          ease: easeOutCubic,
          start: -1,
          done: s.targetMorph < 0.5 ? resolve : undefined,
        };
        s.orbitGlide = {
          fromT: s.theta,
          fromP: s.phi,
          toT: orb.theta + Math.PI * 2,
          toP: orb.phi,
          duration: 1850,
          ease: easeOutCubic,
          start: -1,
          done: s.targetMorph >= 0.5 ? resolve : undefined,
        };
        s.dirty = true;
      }),
    [nearestCopy],
  );

  const spinRandom = React.useCallback(async () => {
    const list = itemsRef.current;
    if (list.length === 0 || spinning) return null;
    const pool = list
      .map((item, idx) => (item.lit !== false ? idx : -1))
      .filter((idx) => idx >= 0 && idx !== stateRef.current.crestIndex);
    const candidates = pool.length > 0 ? pool : list.map((_, idx) => idx);
    const pick = candidates[Math.floor(Math.random() * candidates.length)]!;
    setSpinning(true);
    await spinTo(pick);
    setSpinning(false);
    const chosen = itemsRef.current[pick];
    if (chosen) callbacksRef.current.onSelect?.(chosen, pick);
    return pick;
  }, [spinning, spinTo]);

  React.useImperativeHandle(ref, () => ({ spinTo, focusOn, spinRandom }), [spinTo, focusOn, spinRandom]);

  // Build / refresh texture atlas whenever items change.
  React.useEffect(() => {
    atlasRef.current?.dispose();
    if (items.length === 0) {
      atlasRef.current = null;
      return;
    }
    const created = createTileAtlas(items, () => {
      if (webglRef.current && atlasRef.current) {
        webglRef.current.uploadAtlas(atlasRef.current.info.canvas);
      }
      stateRef.current.dirty = true;
    });
    atlasRef.current = created;
    if (webglRef.current) {
      webglRef.current.uploadAtlas(created.info.canvas);
    }
    stateRef.current.dirty = true;
    return () => {
      created.dispose();
    };
  }, [items]);

  // WebGL2 initialization + resize observer + animation loop.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const webgl = createConstellationWebgl(canvas);
    webglRef.current = webgl;
    if (!webgl) {
      setUsingFallback2d(true);
    } else if (atlasRef.current) {
      webgl.uploadAtlas(atlasRef.current.info.canvas);
    }

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(240, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      stateRef.current.sizeW = w;
      stateRef.current.sizeH = h;
      stateRef.current.dirty = true;
    };
    updateSize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateSize) : null;
    ro?.observe(stage);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const list = itemsRef.current;
      const n = list.length;
      if (n === 0) return;

      let moving = false;

      // Smooth Constellation <-> Sphere morphing
      if (Math.abs(s.morph - s.targetMorph) > 0.001) {
        if (reducedRef.current) {
          s.morph = s.targetMorph;
        } else {
          const step = Math.min(1, dt * 4.2);
          s.morph += (s.targetMorph - s.morph) * step;
          if (Math.abs(s.morph - s.targetMorph) < 0.002) s.morph = s.targetMorph;
        }
        moving = true;
      }

      // Smooth focus parting blend
      const wantFocus = selectedIdRef.current ? 1 : 0;
      if (Math.abs(s.focusBlend - wantFocus) > 0.005) {
        s.focusBlend += (wantFocus - s.focusBlend) * Math.min(1, dt * 8);
        moving = true;
      } else {
        s.focusBlend = wantFocus;
      }

      // Sheet physics
      if (s.glide) {
        if (s.glide.start < 0) s.glide.start = now;
        const t = Math.min(1, (now - s.glide.start) / s.glide.duration);
        const e = s.glide.ease(t);
        s.offsetX = s.glide.fromX + (s.glide.toX - s.glide.fromX) * e;
        s.offsetY = s.glide.fromY + (s.glide.toY - s.glide.fromY) * e;
        if (t >= 1) {
          const done = s.glide.done;
          s.glide = null;
          done?.();
        }
        moving = true;
      } else if (!s.dragging && s.morph < 0.5) {
        const speed = Math.hypot(s.velX, s.velY);
        const wheeling = now - s.lastWheel < 140;
        if (speed > 8 && !reducedRef.current) {
          s.offsetX += s.velX * dt;
          s.offsetY += s.velY * dt;
          const decay = Math.exp(-dt * 4.8);
          s.velX *= decay;
          s.velY *= decay;
          moving = true;
        } else if (!wheeling) {
          const c = nearestCell(s.offsetX, s.offsetY);
          const target = cellCenter(c.col, c.row);
          if (Math.hypot(target.x - s.offsetX, target.y - s.offsetY) > 0.6) {
            s.offsetX += (target.x - s.offsetX) * Math.min(1, dt * 10);
            s.offsetY += (target.y - s.offsetY) * Math.min(1, dt * 10);
            moving = true;
          }
        } else {
          moving = true;
        }
      } else if (s.dragging) {
        moving = true;
      }

      // Sphere orbital physics
      if (s.orbitGlide) {
        if (s.orbitGlide.start < 0) s.orbitGlide.start = now;
        const t = Math.min(1, (now - s.orbitGlide.start) / s.orbitGlide.duration);
        const e = s.orbitGlide.ease(t);
        s.theta = s.orbitGlide.fromT + (s.orbitGlide.toT - s.orbitGlide.fromT) * e;
        s.phi = s.orbitGlide.fromP + (s.orbitGlide.toP - s.orbitGlide.fromP) * e;
        if (t >= 1) {
          const done = s.orbitGlide.done;
          s.orbitGlide = null;
          done?.();
        }
        moving = true;
      } else if (!s.dragging && s.morph > 0.1) {
        if (Math.hypot(s.orbitVelX, s.orbitVelY) > 0.015 && !reducedRef.current) {
          s.theta += s.orbitVelX * dt;
          s.phi = Math.max(-1.25, Math.min(1.25, s.phi + s.orbitVelY * dt));
          const decay = Math.exp(-dt * 4.2);
          s.orbitVelX *= decay;
          s.orbitVelY *= decay;
          moving = true;
        } else if (!reducedRef.current && s.morph > 0.85 && !selectedIdRef.current) {
          // Gentle ambient sphere drift when idle
          s.theta += dt * 0.12;
          moving = true;
        }
      }

      if (!moving && !s.dirty) return;
      s.dirty = false;

      const W = s.sizeW;
      const H = s.sizeH;
      const lens = lensFor(W, H);
      const atlas = atlasRef.current?.info;
      if (!atlas) return;

      const uvCellW = 1 / atlas.cols;
      const uvCellH = 1 / atlas.rows;
      const morphEased = easeInOutCubic(s.morph);
      const points = spherePointsRef.current;
      const sphereCount = points.length;
      const sphereR = Math.min(W, H) * 0.4;
      const tileScale = Math.max(0.72, Math.min(1.18, 5.4 / Math.sqrt(Math.max(12, sphereCount))));
      const sphereTileW = Math.min(118, sphereR * 0.44 * tileScale);
      const sphereTileH = sphereTileW * 1.34;

      const instances: InstancePayload[] = [];
      const hits: HitBox[] = [];

      const selId = selectedIdRef.current;

      if (morphEased < 0.96) {
        // Sheet neighborhood + continuous mapping to Fibonacci points
        const reach = Math.min(lensInverse(Math.hypot(W, H) / 2, lens) + Math.hypot(CELL_W, CELL_H), W * 3.5);
        const rowFrom = Math.floor((s.offsetY - reach) / CELL_H);
        const rowTo = Math.ceil((s.offsetY + reach) / CELL_H);
        const colFrom = Math.floor((s.offsetX - reach) / CELL_W) - 1;
        const colTo = Math.ceil((s.offsetX + reach) / CELL_W) + 1;
        let slotCursor = 0;

        for (let row = rowFrom; row <= rowTo; row += 1) {
          for (let col = colFrom; col <= colTo; col += 1) {
            const c = cellCenter(col, row);
            const dx = c.x - s.offsetX;
            const dy = c.y - s.offsetY;
            if (dx * dx + dy * dy > reach * reach) continue;
            const idx = tileAt(col, row, n);
            const assignedSlot = slotCursor < sphereCount ? slotCursor : -1;
            slotCursor += 1;
            const extraWrap = assignedSlot < 0;
            // Fade extra wrap copies once mostly morphed into a sphere.
            if (extraWrap && morphEased > 0.35) continue;

            const item = list[idx]!;
            const aCol = idx % atlas.cols;
            const aRow = Math.floor(idx / atlas.cols);
            const rawPt = points[assignedSlot >= 0 ? assignedSlot : idx % sphereCount] ?? { x: 0, y: 0, z: 1 };
            const rot = rotateOrbit(rawPt, s.theta, s.phi);
            const isSel = selId === item.id;
            const isHov = s.hoverIndex === idx;

            instances.push({
              sheetX: dx,
              sheetY: dy,
              sphereX: rot.x,
              sphereY: rot.y,
              sphereZ: rot.z,
              uvX: aCol * uvCellW,
              uvY: aRow * uvCellH,
              dim: item.lit === false ? 1 : extraWrap ? morphEased * 2.5 : 0,
              selected: isSel ? 1 : 0,
              focused: isSel ? 1 : 0,
              hover: isHov ? 1 : 0,
            });

            // Hitbox interpolation
            const pSheet = projectSheet(dx, dy, lens);
            const camZ = sphereR * 2.75;
            const focal = sphereR * 2.25;
            const persp = focal / Math.max(40, camZ - rot.z * sphereR);
            const sx = rot.x * sphereR * persp;
            const sy = -rot.y * sphereR * persp;

            const hx = pSheet.x * (1 - morphEased) + sx * morphEased;
            const hy = pSheet.y * (1 - morphEased) + sy * morphEased;
            const hw = ((CELL_W / 2) * pSheet.scale) * (1 - morphEased) + ((sphereTileW / 2) * persp) * morphEased;
            const hh = ((CELL_H / 2) * pSheet.scale) * (1 - morphEased) + ((sphereTileH / 2) * persp) * morphEased;

            if (morphEased < 0.5 || rot.z > -0.15) {
              hits.push({
                x: hx,
                y: hy,
                hw,
                hh,
                z: morphEased < 0.5 ? pSheet.height : rot.z,
                index: idx,
                col,
                row,
              });
            }
          }
        }
      } else {
        // Pure Sphere mode: render a full, dense Fibonacci globe wrapping items cleanly.
        for (let slot = 0; slot < sphereCount; slot += 1) {
          const idx = slot % n;
          const item = list[idx]!;
          const aCol = idx % atlas.cols;
          const aRow = Math.floor(idx / atlas.cols);
          const rawPt = points[slot] ?? { x: 0, y: 0, z: 1 };
          const rot = rotateOrbit(rawPt, s.theta, s.phi);
          const isSel = selId === item.id;
          const isHov = s.hoverIndex === idx;
          const copy = nearestCopy(idx);

          instances.push({
            sheetX: copy.x - s.offsetX,
            sheetY: copy.y - s.offsetY,
            sphereX: rot.x,
            sphereY: rot.y,
            sphereZ: rot.z,
            uvX: aCol * uvCellW,
            uvY: aRow * uvCellH,
            dim: item.lit === false ? 1 : 0,
            selected: isSel ? 1 : 0,
            focused: isSel ? 1 : 0,
            hover: isHov ? 1 : 0,
          });

          if (rot.z > -0.15) {
            const camZ = sphereR * 2.75;
            const focal = sphereR * 2.25;
            const persp = focal / Math.max(40, camZ - rot.z * sphereR);
            hits.push({
              x: rot.x * sphereR * persp,
              y: -rot.y * sphereR * persp,
              hw: (sphereTileW / 2) * persp,
              hh: (sphereTileH / 2) * persp,
              z: rot.z,
              index: idx,
              col: 0,
              row: 0,
            });
          }
        }
      }

      s.hits = hits;

      // Track the front-most / crest item
      let frontIdx: number | null = null;
      if (morphEased < 0.5) {
        const crest = nearestCell(s.offsetX, s.offsetY);
        frontIdx = tileAt(crest.col, crest.row, n);
      } else {
        let bestZ = -2;
        for (const h of hits) {
          if (h.z > bestZ) {
            bestZ = h.z;
            frontIdx = h.index;
          }
        }
      }
      if (frontIdx !== s.crestIndex) {
        s.crestIndex = frontIdx;
        setCrestIdx(frontIdx);
      }

      if (webglRef.current) {
        const bg = readTokenRgb(stage, "--background", [0.06, 0.07, 0.09]);
        const accent = readTokenRgb(stage, "--primary", [0.42, 0.56, 1]);
        webglRef.current.render(instances, {
          width: W,
          height: H,
          a: lens.a,
          s: lens.s,
          b: lens.b,
          cellW: CELL_W,
          cellH: CELL_H,
          morph: morphEased,
          sphereRadius: sphereR,
          sphereTileW,
          sphereTileH,
          velX: s.velX,
          velY: s.velY,
          focusBlend: s.focusBlend,
          ditherMode: effectRef.current === "dither" ? 1 : 0,
          glassMode: effectRef.current === "glass" ? 1 : 0,
          uvCellW,
          uvCellH,
          bg,
          accent,
        });
      } else {
        // Canvas2D fallback when WebGL2 is unavailable
        const ctx2d = canvas.getContext("2d");
        if (ctx2d) {
          const dpr = canvas.width / W;
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx2d.clearRect(0, 0, W, H);
          const sorted = [...hits].sort((a, b) => a.z - b.z);
          for (const h of sorted) {
            const aCol = h.index % atlas.cols;
            const aRow = Math.floor(h.index / atlas.cols);
            const sx = aCol * atlas.cellW;
            const sy = aRow * atlas.cellH;
            const x = W / 2 + h.x - h.hw;
            const y = H / 2 + h.y - h.hh;
            ctx2d.save();
            ctx2d.globalAlpha = list[h.index]?.lit === false ? 0.22 : Math.max(0.25, Math.min(1, h.z + 0.55));
            ctx2d.drawImage(atlas.canvas, sx, sy, atlas.cellW, atlas.cellH, x, y, h.hw * 2, h.hh * 2);
            ctx2d.restore();
          }
        }
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      webgl?.dispose();
      webglRef.current = null;
    };
  }, [nearestCopy]);

  // Pointer, wheel and keyboard interactions
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let last = { x: 0, y: 0, t: 0 };
    let moved = 0;

    const toLocal = (e: PointerEvent | WheelEvent) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: e.clientX - r.left - r.width / 2,
        y: e.clientY - r.top - r.height / 2,
      };
    };

    const hitTest = (p: { x: number; y: number }): HitBox | null => {
      let best: HitBox | null = null;
      for (const h of stateRef.current.hits) {
        if (Math.abs(p.x - h.x) <= h.hw && Math.abs(p.y - h.y) <= h.hh) {
          if (!best || h.z > best.z) best = h;
        }
      }
      return best;
    };

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const s = stateRef.current;
      s.dragging = true;
      s.glide = null;
      s.orbitGlide = null;
      s.velX = 0;
      s.velY = 0;
      s.orbitVelX = 0;
      s.orbitVelY = 0;
      moved = 0;
      last = { ...toLocal(e), t: e.timeStamp };
      canvas.style.cursor = "grabbing";
    };

    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      const s = stateRef.current;
      if (!s.dragging) {
        const h = hitTest(p);
        const nextIdx = h ? h.index : null;
        if (nextIdx !== s.hoverIndex) {
          s.hoverIndex = nextIdx;
          s.dirty = true;
          setHoveredIdx(nextIdx);
          callbacksRef.current.onHover?.(nextIdx !== null ? (itemsRef.current[nextIdx] ?? null) : null, nextIdx);
        }
        canvas.style.cursor = h ? "pointer" : "grab";
        return;
      }
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      const dt = Math.max(1, e.timeStamp - last.t) / 1000;
      moved += Math.hypot(dx, dy);

      if (s.morph < 0.5) {
        const scale = centreScale(lensFor(s.sizeW, s.sizeH));
        s.offsetX -= dx / scale;
        s.offsetY -= dy / scale;
        s.velX = -dx / scale / dt;
        s.velY = -dy / scale / dt;
      } else {
        const sens = 0.0055;
        s.theta += dx * sens;
        s.phi = Math.max(-1.25, Math.min(1.25, s.phi + dy * sens));
        s.orbitVelX = (dx * sens) / dt;
        s.orbitVelY = (dy * sens) / dt;
      }
      last = { ...p, t: e.timeStamp };
      s.dirty = true;
    };

    const onUp = (e: PointerEvent) => {
      const s = stateRef.current;
      if (!s.dragging) return;
      s.dragging = false;
      canvas.style.cursor = "grab";
      if (moved < 6) {
        s.velX = 0;
        s.velY = 0;
        s.orbitVelX = 0;
        s.orbitVelY = 0;
        const h = hitTest(toLocal(e));
        if (h) {
          const item = itemsRef.current[h.index];
          if (item) {
            if (h.index === s.crestIndex || selectedIdRef.current !== null) {
              callbacksRef.current.onSelect?.(item, h.index);
            }
            void focusOn(h.index);
          }
        }
      }
      s.dirty = true;
    };

    const onLeave = () => {
      const s = stateRef.current;
      if (!s.dragging && s.hoverIndex !== null) {
        s.hoverIndex = null;
        s.dirty = true;
        setHoveredIdx(null);
        callbacksRef.current.onHover?.(null, null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = stateRef.current;
      s.glide = null;
      s.orbitGlide = null;
      const k = e.deltaMode === 1 ? 16 : 1;
      if (s.morph < 0.5) {
        const scale = centreScale(lensFor(s.sizeW, s.sizeH));
        s.offsetX += (e.deltaX * k) / scale;
        s.offsetY += (e.deltaY * k) / scale;
      } else {
        s.theta += e.deltaX * k * 0.003;
        s.phi = Math.max(-1.25, Math.min(1.25, s.phi + e.deltaY * k * 0.003));
      }
      s.lastWheel = performance.now();
      s.dirty = true;
    };

    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [focusOn]);

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    const n = items.length;
    if (n === 0) return;
    const s = stateRef.current;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (s.morph < 0.5) {
        const here = nearestCell(s.offsetX, s.offsetY);
        const delta =
          e.key === "ArrowRight" ? [1, 0] : e.key === "ArrowLeft" ? [-1, 0] : e.key === "ArrowUp" ? [0, -1] : [0, 1];
        const nextCell = cellCenter(here.col + delta[0]!, here.row + delta[1]!);
        s.glide = {
          fromX: s.offsetX,
          fromY: s.offsetY,
          toX: nextCell.x,
          toY: nextCell.y,
          duration: 280,
          ease: easeOutCubic,
          start: -1,
        };
        s.dirty = true;
      } else {
        const cur = s.crestIndex ?? 0;
        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        void focusOn((cur + step + n) % n);
      }
    } else if (e.key === "Enter" && s.crestIndex !== null) {
      const item = items[s.crestIndex];
      if (item) {
        e.preventDefault();
        onSelect?.(item, s.crestIndex);
      }
    }
  };

  const hudIdx = hoveredIdx ?? crestIdx;
  const hudItem = hudIdx !== null ? (items[hudIdx] ?? null) : null;

  return (
    <div
      ref={stageRef}
      data-slot="constellation-grid"
      data-mode={mode}
      data-fallback={usingFallback2d ? "canvas2d" : "webgl2"}
      {...effectProps(effect)}
      tabIndex={0}
      role="listbox"
      aria-label={`Spatial ${mode} explorer`}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken/70 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 select-none",
        effectClass(effect),
        className,
      )}
      style={{ height, ...style }}
      {...props}
    >
      {items.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-sm text-muted-foreground">
          No items to explore.
        </div>
      ) : (
        <canvas ref={canvasRef} className="block size-full" />
      )}

      {/* Top floating morph controls */}
      {showControls || showRandomButton ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
          {showControls ? (
            <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-raised/85 p-0.5 shadow-sm backdrop-blur-md">
              <button
                type="button"
                onClick={() => setMode("constellation")}
                aria-pressed={mode === "constellation"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors press",
                  mode === "constellation"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Orbit className="size-3.5" />
                Constellation
              </button>
              <button
                type="button"
                onClick={() => setMode("sphere")}
                aria-pressed={mode === "sphere"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors press",
                  mode === "sphere"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Globe className="size-3.5" />
                Sphere
              </button>
            </div>
          ) : (
            <span />
          )}

          {showRandomButton && items.length > 1 ? (
            <button
              type="button"
              disabled={spinning}
              onClick={() => void spinRandom()}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-raised/85 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-md transition-colors press hover:bg-accent disabled:opacity-60"
            >
              <Dices className="size-3.5 text-primary" />
              {spinning ? "Spinning..." : "Random"}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Bottom sticky preview HUD */}
      {hudItem && hudIdx !== null ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
          {renderHud ? (
            <div className="pointer-events-auto">
              {renderHud(hudItem, { index: hudIdx, open: () => onSelect?.(hudItem, hudIdx) })}
            </div>
          ) : (
            <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border border-line bg-surface-raised/90 p-2 shadow-lg backdrop-blur-md">
              {hudItem.image ? (
                <img
                  src={hudItem.image}
                  alt=""
                  className="size-11 shrink-0 rounded-lg border border-line/60 object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-foreground">{hudItem.title}</p>
                  {hudItem.badge ? (
                    <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                      {hudItem.badge}
                    </span>
                  ) : null}
                </div>
                {hudItem.subtitle || hudItem.meta ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {[hudItem.subtitle, hudItem.meta].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </div>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(hudItem, hudIdx)}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-background text-foreground transition-colors press hover:bg-accent"
                  aria-label={`Open ${hudItem.title}`}
                >
                  <ArrowUpRight className="size-4" />
                </button>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}) as <T extends ConstellationItem = ConstellationItem>(
  props: ConstellationGridProps<T> & { ref?: React.ForwardedRef<ConstellationGridHandle> },
) => React.ReactElement;
