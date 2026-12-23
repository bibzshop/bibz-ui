"use client";

/**
 * ConstellationGrid — spatial WebGL2 media/data explorer with continuous
 * morphing between an endless optical Constellation sheet and a pole-free 3D
 * Fibonacci Sphere driven by quaternion trackball rotation.
 *
 * Zero external WebGL dependencies (raw WebGL2 + Canvas2D fallback). Features
 * damped, jitter-free drag inertia, anti-aliased SDF tile shapes (`rounded`,
 * `square`, `circle`, `hexagon`, `squircle`, `organic`, `morph`), configurable
 * card spacing (`tileGap`), optical lens dome, elasticity, edge curl, chromatic
 * dispersion, brick/grid layouts, snapping, `lit` filter dimming, `spinTo`
 * random draw, keyboard arrows, and a sticky preview HUD.
 */
import * as React from "react";

import { ArrowUpRight, Dices, Globe, Orbit } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { createTileAtlas } from "@/registry/data/lib/spatial-atlas";
import {
  blockCols,
  CELL_H,
  CELL_W,
  cellCenter,
  centreScale,
  easeInOutCubic,
  easeOutCubic,
  fibonacciSphere,
  lensFor,
  lensInverse,
  nearestCell,
  PLATEAU,
  projectSheet,
  type Quat,
  quatAlignToFront,
  quatFromAxisAngle,
  quatMultiply,
  quatNormalize,
  quatRotateVec3,
  quatSlerp,
  type SheetLayout,
  tileAt,
} from "./math";
import {
  type ConstellationWebgl,
  createConstellationWebgl,
  type InstancePayload,
  TILE_SHAPE_INDEX,
  type TileShape,
} from "./webgl";

export type SpatialMode = "constellation" | "sphere";
export type { SheetLayout, TileShape };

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

  // ── Geometry & Shape ──────────────────────────────────────────────────────
  /** Sheet arrangement: staggered `"brick"` or orthogonal `"grid"`. Default `"brick"`. */
  layout?: SheetLayout;
  /** Tile silhouette SDF: `"rounded" | "square" | "circle" | "hexagon" | "squircle" | "organic" | "morph"`. Default `"rounded"`. */
  tileShape?: TileShape;
  /** Base tile cell width in grid px. Default `108`. */
  cellWidth?: number;
  /** Base tile cell height in grid px. Default `148`. */
  cellHeight?: number;
  /** Spacing gap between adjacent cards in px (applies to both Sheet and Sphere). Default `12`. */
  tileGap?: number;
  /** Normalized corner radius for `"rounded"` shape (`0.02`–`0.45`). Default `0.12`. */
  cornerRadius?: number;

  // ── Optics & Surface ──────────────────────────────────────────────────────
  /** Optical dome bulge (`0` = flat grid, `0.65` = balanced lens, `1.5` = strong magnifier). Default `0.65`. */
  lensBulge?: number;
  /** Central lens plateau radius in grid px (`50`–`260`). Default `110`. */
  lensRadius?: number;
  /** Velocity-reactive drag stretch/shear (`0` = completely rigid, `1` = fluid). Default `0.15`. */
  elasticity?: number;
  /** Subtle perimeter barrel curl near viewport edges (`0`–`1.5`). Default `0.25`. */
  edgeCurl?: number;
  /** Chromatic RGB refraction intensity near bent edges (`0`–`2`). Default `0.35`. */
  dispersion?: number;
  /** Directional studio lighting & depth shading intensity (`0`–`1.5`). Default `0.65`. */
  lighting?: number;

  // ── Physics & Interaction ─────────────────────────────────────────────────
  /** Inertia decay rate after releasing drag (`1.5`–`14`, higher stops faster). Default `5.5`. */
  friction?: number;
  /** Gently snap to the nearest tile center when coasting stops. Default `true`. */
  snap?: boolean;
  /** Snap settling speed (`2`–`20`). Default `8`. */
  snapStrength?: number;
  /** Pointer drag sensitivity multiplier (`0.3`–`2.5`). Default `1`. */
  dragSensitivity?: number;
  /** Mouse wheel / trackpad scroll sensitivity (`0` disables wheel capture). Default `1`. */
  wheelSensitivity?: number;

  // ── Sphere Mode (pole-free quaternion trackball) ──────────────────────────
  /** Ambient idle sphere drift speed in rad/s (`0` disables auto-drift). Default `0.12`. */
  sphereAutoRotate?: number;
  /** Relative 3D globe scale (`0.6`–`1.4`). Default `1`. */
  sphereScale?: number;

  // ── Chrome & Styling ──────────────────────────────────────────────────────
  /** Show floating Constellation / Sphere morph pill. Default `true`. */
  showControls?: boolean;
  /** Show "Random" dice spin button. Default `true`. */
  showRandomButton?: boolean;
  /** Show bottom preview HUD card. Default `true`. */
  showHud?: boolean;
  /** Stage frame treatment. Default `"default"`. */
  variant?: "default" | "bordered" | "elevated";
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
  slot: number;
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

interface QuatGlide {
  fromQ: Quat;
  toQ: Quat;
  spinTurns: number;
  duration: number;
  ease: (t: number) => number;
  start: number;
  done?: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const INITIAL_SPHERE_QUAT: Quat = quatNormalize(
  quatMultiply(quatFromAxisAngle(1, 0, 0, 0.14), quatFromAxisAngle(0, 1, 0, 0.28)),
);

const ISOTROPIC_SHAPES = new Set<TileShape>(["circle", "hexagon", "organic", "morph"]);

function readTokenRgb(
  el: HTMLElement | null,
  token: string,
  fallback: [number, number, number],
): [number, number, number] {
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

function clipShape2d(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, shape: TileShape) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) / 2;
  ctx.beginPath();
  if (shape === "circle" || shape === "organic" || shape === "morph") {
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  } else if (shape === "hexagon") {
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape === "square") {
    ctx.rect(x, y, w, h);
  } else {
    const rad = Math.min(w, h) * (shape === "squircle" ? 0.24 : 0.12);
    ctx.roundRect(x, y, w, h, rad);
  }
  ctx.clip();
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
    layout = "brick",
    tileShape = "rounded",
    cellWidth = CELL_W,
    cellHeight = CELL_H,
    tileGap = 12,
    cornerRadius = 0.12,
    lensBulge = 0.65,
    lensRadius: lensPlateau = PLATEAU,
    elasticity = 0.15,
    edgeCurl = 0.25,
    dispersion = 0.35,
    lighting = 0.65,
    friction = 5.5,
    snap = true,
    snapStrength = 8,
    dragSensitivity = 1,
    wheelSensitivity = 1,
    sphereAutoRotate = 0.12,
    sphereScale = 1,
    showControls = true,
    showRandomButton = true,
    showHud = true,
    variant = "default",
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

  // For isotropic shapes (circle, hexagon, organic, morph), make default cells square-balanced
  // so tiles tessellate neatly with uniform gaps.
  const effectiveCellW = Math.max(
    56,
    ISOTROPIC_SHAPES.has(tileShape) && cellWidth === CELL_W && cellHeight === CELL_H ? 128 : cellWidth,
  );
  const effectiveCellH = Math.max(
    56,
    ISOTROPIC_SHAPES.has(tileShape) && cellWidth === CELL_W && cellHeight === CELL_H ? 128 : cellHeight,
  );

  const paramsRef = React.useRef({
    layout,
    tileShape,
    cellW: effectiveCellW,
    cellH: effectiveCellH,
    tileGap: clamp(tileGap, 0, 44),
    cornerRadius: clamp(cornerRadius, 0.01, 0.45),
    lensBulge: clamp(lensBulge, 0, 1.6),
    lensPlateau: clamp(lensPlateau, 40, 280),
    elasticity: clamp(elasticity, 0, 1.5),
    edgeCurl: clamp(edgeCurl, 0, 1.5),
    dispersion: clamp(dispersion, 0, 2),
    lighting: clamp(lighting, 0, 1.5),
    friction: clamp(friction, 1.2, 16),
    snap,
    snapStrength: clamp(snapStrength, 1.5, 22),
    dragSensitivity: clamp(dragSensitivity, 0.25, 3),
    wheelSensitivity: clamp(wheelSensitivity, 0, 3),
    sphereAutoRotate: clamp(sphereAutoRotate, 0, 1.5),
    sphereScale: clamp(sphereScale, 0.55, 1.45),
  });
  paramsRef.current = {
    layout,
    tileShape,
    cellW: effectiveCellW,
    cellH: effectiveCellH,
    tileGap: clamp(tileGap, 0, 44),
    cornerRadius: clamp(cornerRadius, 0.01, 0.45),
    lensBulge: clamp(lensBulge, 0, 1.6),
    lensPlateau: clamp(lensPlateau, 40, 280),
    elasticity: clamp(elasticity, 0, 1.5),
    edgeCurl: clamp(edgeCurl, 0, 1.5),
    dispersion: clamp(dispersion, 0, 2),
    lighting: clamp(lighting, 0, 1.5),
    friction: clamp(friction, 1.2, 16),
    snap,
    snapStrength: clamp(snapStrength, 1.5, 22),
    dragSensitivity: clamp(dragSensitivity, 0.25, 3),
    wheelSensitivity: clamp(wheelSensitivity, 0, 3),
    sphereAutoRotate: clamp(sphereAutoRotate, 0, 1.5),
    sphereScale: clamp(sphereScale, 0.55, 1.45),
  };

  // Live animation state in refs so RAF runs at 60fps without React re-renders.
  const stateRef = React.useRef({
    offsetX: 0,
    offsetY: 0,
    velX: 0,
    velY: 0,
    dragVelX: 0,
    dragVelY: 0,
    smoothVelX: 0,
    smoothVelY: 0,
    lastDragMoveAt: 0,
    // Pole-free 3D sphere trackball orientation (unit quaternion) & angular velocities
    quat: INITIAL_SPHERE_QUAT as Quat,
    angVelX: 0,
    angVelY: 0,
    dragAngX: 0,
    dragAngY: 0,
    morph: mode === "sphere" ? 1 : 0,
    targetMorph: mode === "sphere" ? 1 : 0,
    focusBlend: 0,
    time: 0,
    dragging: false,
    lastWheel: 0,
    glide: null as Glide | null,
    quatGlide: null as QuatGlide | null,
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

  // Generous uniform Fibonacci shell (60+ points) so the sphere looks lush and pole-free.
  const sphereSlotCount = Math.max(60, items.length);
  const spherePoints = React.useMemo(() => fibonacciSphere(sphereSlotCount), [sphereSlotCount]);
  const spherePointsRef = React.useRef(spherePoints);
  spherePointsRef.current = spherePoints;

  const nearestCopy = React.useCallback((index: number): { x: number; y: number } => {
    const n = itemsRef.current.length;
    if (n <= 0) return { x: 0, y: 0 };
    const p = paramsRef.current;
    const cols = blockCols(n, p.cellW, p.cellH);
    const rows = Math.max(1, Math.ceil(n / cols));
    const baseCol = index % cols;
    const baseRow = Math.floor(index / cols);
    const here = nearestCell(stateRef.current.offsetX, stateRef.current.offsetY, p.cellW, p.cellH, p.layout);
    const k = Math.round((here.row - baseRow) / rows);
    const j = Math.round((here.col - baseCol) / cols);
    return cellCenter(baseCol + j * cols, baseRow + k * rows, p.cellW, p.cellH, p.layout);
  }, []);

  /** Find the target quaternion bringing the nearest visible copy of `index` (or exact `slot`) to +Z. */
  const targetSphereQuatFor = React.useCallback((index: number, preferredSlot?: number): Quat => {
    const s = stateRef.current;
    const n = itemsRef.current.length;
    const pts = spherePointsRef.current;
    if (n <= 0 || pts.length === 0) return s.quat;

    let bestPt = pts[preferredSlot !== undefined ? preferredSlot : index % pts.length]!;
    if (preferredSlot === undefined) {
      let bestZ = -2;
      for (let slot = 0; slot < pts.length; slot += 1) {
        if (slot % n !== index) continue;
        const rot = quatRotateVec3(pts[slot]!, s.quat);
        if (rot.z > bestZ) {
          bestZ = rot.z;
          bestPt = pts[slot]!;
        }
      }
    }
    const currentPos = quatRotateVec3(bestPt, s.quat);
    const delta = quatAlignToFront(currentPos);
    return quatNormalize(quatMultiply(delta, s.quat));
  }, []);

  const focusOn = React.useCallback(
    (index: number, preferredSlot?: number) =>
      new Promise<void>((resolve) => {
        const s = stateRef.current;
        const n = itemsRef.current.length;
        if (n <= 0 || index < 0 || index >= n) {
          resolve();
          return;
        }
        s.velX = 0;
        s.velY = 0;
        s.dragVelX = 0;
        s.dragVelY = 0;
        s.angVelX = 0;
        s.angVelY = 0;
        s.dragAngX = 0;
        s.dragAngY = 0;

        const target = nearestCopy(index);
        const toQ = targetSphereQuatFor(index, preferredSlot);

        if (reducedRef.current) {
          s.offsetX = target.x;
          s.offsetY = target.y;
          s.quat = toQ;
          s.dirty = true;
          resolve();
          return;
        }

        const dur = 520;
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
        s.quatGlide = {
          fromQ: s.quat,
          toQ,
          spinTurns: 0,
          duration: dur,
          ease: easeInOutCubic,
          start: -1,
          done: s.targetMorph >= 0.5 ? resolve : undefined,
        };
        s.dirty = true;
      }),
    [nearestCopy, targetSphereQuatFor],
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
        s.dragVelX = 0;
        s.dragVelY = 0;
        s.angVelX = 0;
        s.angVelY = 0;
        s.dragAngX = 0;
        s.dragAngY = 0;

        const p = paramsRef.current;
        const near = nearestCopy(index);
        const period = blockCols(n, p.cellW, p.cellH) * p.cellW;
        const toQ = targetSphereQuatFor(index);

        if (reducedRef.current) {
          s.offsetX = near.x;
          s.offsetY = near.y;
          s.quat = toQ;
          s.dirty = true;
          resolve();
          return;
        }

        s.glide = {
          fromX: s.offsetX,
          fromY: s.offsetY,
          toX: near.x + period,
          toY: near.y,
          duration: 1650,
          ease: easeOutCubic,
          start: -1,
          done: s.targetMorph < 0.5 ? resolve : undefined,
        };
        s.quatGlide = {
          fromQ: s.quat,
          toQ,
          spinTurns: 1,
          duration: 1650,
          ease: easeOutCubic,
          start: -1,
          done: s.targetMorph >= 0.5 ? resolve : undefined,
        };
        s.dirty = true;
      }),
    [nearestCopy, targetSphereQuatFor],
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

  React.useImperativeHandle(ref, () => ({ spinTo, focusOn: (i) => focusOn(i), spinRandom }), [
    spinTo,
    focusOn,
    spinRandom,
  ]);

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
    let visible = true;
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true;
            if (visible && !rafId) {
              lastTime = performance.now();
              rafId = requestAnimationFrame(frame);
            }
          })
        : null;
    io?.observe(stage);

    const frame = (now: number) => {
      if (!visible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const p = paramsRef.current;
      const list = itemsRef.current;
      const n = list.length;
      if (n === 0) return;

      let moving = false;

      // Living shapes (organic / morph) advance continuous shader time gently.
      if (!reducedRef.current && (p.tileShape === "organic" || p.tileShape === "morph")) {
        s.time += dt;
        moving = true;
      }

      // Smooth Constellation <-> Sphere morphing
      if (Math.abs(s.morph - s.targetMorph) > 0.001) {
        if (reducedRef.current) {
          s.morph = s.targetMorph;
        } else {
          const step = Math.min(1, dt * 4.5);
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
        const prevX = s.offsetX;
        const prevY = s.offsetY;
        s.offsetX = s.glide.fromX + (s.glide.toX - s.glide.fromX) * e;
        s.offsetY = s.glide.fromY + (s.glide.toY - s.glide.fromY) * e;
        s.velX = (s.offsetX - prevX) / dt;
        s.velY = (s.offsetY - prevY) / dt;
        if (t >= 1) {
          s.velX = 0;
          s.velY = 0;
          const done = s.glide.done;
          s.glide = null;
          done?.();
        }
        moving = true;
      } else if (!s.dragging && s.morph < 0.5) {
        const speed = Math.hypot(s.velX, s.velY);
        const wheeling = now - s.lastWheel < 140;
        if (speed > 6 && !reducedRef.current) {
          s.offsetX += s.velX * dt;
          s.offsetY += s.velY * dt;
          const decay = Math.exp(-dt * p.friction);
          s.velX *= decay;
          s.velY *= decay;
          moving = true;
        } else {
          s.velX = 0;
          s.velY = 0;
          if (!wheeling && p.snap) {
            const c = nearestCell(s.offsetX, s.offsetY, p.cellW, p.cellH, p.layout);
            const target = cellCenter(c.col, c.row, p.cellW, p.cellH, p.layout);
            if (Math.hypot(target.x - s.offsetX, target.y - s.offsetY) > 0.5) {
              const alpha = 1 - Math.exp(-dt * p.snapStrength);
              s.offsetX += (target.x - s.offsetX) * alpha;
              s.offsetY += (target.y - s.offsetY) * alpha;
              moving = true;
            }
          } else if (wheeling) {
            moving = true;
          }
        }
      } else if (s.dragging) {
        if (now - s.lastDragMoveAt > 36) {
          const relax = Math.exp(-dt * 14);
          s.dragVelX *= relax;
          s.dragVelY *= relax;
          s.dragAngX *= relax;
          s.dragAngY *= relax;
        }
        moving = true;
      }

      // Frame-rate-independent visual velocity smoothing (eliminates cloth jitter!)
      const targetVisVelX = reducedRef.current ? 0 : s.dragging ? s.dragVelX : s.velX;
      const targetVisVelY = reducedRef.current ? 0 : s.dragging ? s.dragVelY : s.velY;
      const velAlpha = 1 - Math.exp(-dt * 11);
      s.smoothVelX += (targetVisVelX - s.smoothVelX) * velAlpha;
      s.smoothVelY += (targetVisVelY - s.smoothVelY) * velAlpha;
      if (Math.hypot(s.smoothVelX, s.smoothVelY) > 1.5) {
        moving = true;
      } else {
        s.smoothVelX = 0;
        s.smoothVelY = 0;
      }

      // Pole-free Quaternion Trackball Sphere physics
      if (s.quatGlide) {
        if (s.quatGlide.start < 0) s.quatGlide.start = now;
        const t = Math.min(1, (now - s.quatGlide.start) / s.quatGlide.duration);
        const e = s.quatGlide.ease(t);
        const baseQ = quatSlerp(s.quatGlide.fromQ, s.quatGlide.toQ, e);
        if (s.quatGlide.spinTurns > 0) {
          // Celebratory extra full turn around a gentle diagonal axis that lands cleanly at 0 at e=1
          const spinQ = quatFromAxisAngle(0.18, 0.98, 0, Math.PI * 2 * s.quatGlide.spinTurns * e);
          s.quat = quatNormalize(quatMultiply(spinQ, baseQ));
        } else {
          s.quat = baseQ;
        }
        if (t >= 1) {
          s.quat = s.quatGlide.toQ;
          const done = s.quatGlide.done;
          s.quatGlide = null;
          done?.();
        }
        moving = true;
      } else if (!s.dragging && s.morph > 0.1) {
        const angSpeed = Math.hypot(s.angVelX, s.angVelY);
        if (angSpeed > 0.008 && !reducedRef.current) {
          const stepAngle = angSpeed * dt;
          const dq = quatFromAxisAngle(s.angVelY / angSpeed, s.angVelX / angSpeed, 0, stepAngle);
          s.quat = quatNormalize(quatMultiply(dq, s.quat));
          const decay = Math.exp(-dt * Math.max(2, p.friction * 0.72));
          s.angVelX *= decay;
          s.angVelY *= decay;
          moving = true;
        } else {
          s.angVelX = 0;
          s.angVelY = 0;
          if (!reducedRef.current && s.morph > 0.85 && !selectedIdRef.current && p.sphereAutoRotate > 0.001) {
            // Weightless diagonal celestial drift (no vertical pole axis)
            const driftQ = quatFromAxisAngle(0.24, 0.97, 0, dt * p.sphereAutoRotate);
            s.quat = quatNormalize(quatMultiply(driftQ, s.quat));
            moving = true;
          }
        }
      }

      if (!moving && !s.dirty) return;
      s.dirty = false;

      const W = s.sizeW;
      const H = s.sizeH;
      const lens = lensFor(W, H, { bulge: p.lensBulge, plateau: p.lensPlateau, cellH: p.cellH });
      const atlas = atlasRef.current?.info;
      if (!atlas) return;

      const uvCellW = 1 / atlas.cols;
      const uvCellH = 1 / atlas.rows;
      const morphEased = easeInOutCubic(s.morph);
      const points = spherePointsRef.current;
      const sphereCount = points.length;
      const sphereR = Math.min(W, H) * 0.42 * p.sphereScale;

      // Apply tileGap cleanly in BOTH Constellation Sheet and Sphere modes!
      const drawW = Math.max(24, p.cellW - p.tileGap);
      const drawH = Math.max(24, p.cellH - p.tileGap);
      const gapRatio = clamp(1 - p.tileGap / Math.max(48, Math.min(p.cellW, p.cellH) * 1.15), 0.42, 1.05);
      // Surface area per tile on a unit sphere ~ 4*pi / sphereCount -> linear chord ~ sqrt(4*pi / sphereCount)
      const chord = Math.sqrt((4 * Math.PI) / Math.max(12, sphereCount));
      const aspect = clamp(drawH / Math.max(1, drawW), 0.72, 1.5);
      const sphereTileBase = sphereR * chord * 0.74 * gapRatio;
      const sphereTileW = clamp(sphereTileBase / Math.sqrt(aspect), 28, 126);
      const sphereTileH = sphereTileW * aspect;

      const camZ = sphereR * 3.1;
      const focal = sphereR * 2.55;

      const instances: InstancePayload[] = [];
      const hits: HitBox[] = [];

      const selId = selectedIdRef.current;

      if (morphEased < 0.96) {
        const reach = Math.min(lensInverse(Math.hypot(W, H) / 2, lens) + Math.hypot(p.cellW, p.cellH), W * 3.5);
        const rowFrom = Math.floor((s.offsetY - reach) / p.cellH);
        const rowTo = Math.ceil((s.offsetY + reach) / p.cellH);
        const colFrom = Math.floor((s.offsetX - reach) / p.cellW) - 1;
        const colTo = Math.ceil((s.offsetX + reach) / p.cellW) + 1;
        let slotCursor = 0;

        for (let row = rowFrom; row <= rowTo; row += 1) {
          for (let col = colFrom; col <= colTo; col += 1) {
            const c = cellCenter(col, row, p.cellW, p.cellH, p.layout);
            const dx = c.x - s.offsetX;
            const dy = c.y - s.offsetY;
            if (dx * dx + dy * dy > reach * reach) continue;
            const idx = tileAt(col, row, n, p.cellW, p.cellH);
            const assignedSlot = slotCursor < sphereCount ? slotCursor : -1;
            slotCursor += 1;
            const extraWrap = assignedSlot < 0;
            if (extraWrap && morphEased > 0.35) continue;

            const item = list[idx]!;
            const aCol = idx % atlas.cols;
            const aRow = Math.floor(idx / atlas.cols);
            const rawPt = points[assignedSlot >= 0 ? assignedSlot : idx % sphereCount] ?? { x: 0, y: 0, z: 1 };
            const rot = quatRotateVec3(rawPt, s.quat);
            const isSel = selId === item.id;
            const isHov = s.hoverIndex === idx;
            const seed = (((idx * 0.6180339887 + ((col * 7 + row * 13) & 31) * 0.03125) % 1) + 1) % 1;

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
              seed,
            });

            const pSheet = projectSheet(dx, dy, lens);
            const persp = focal / Math.max(40, camZ - rot.z * sphereR);
            const sx = rot.x * sphereR * persp;
            const sy = -rot.y * sphereR * persp;

            const hx = pSheet.x * (1 - morphEased) + sx * morphEased;
            const hy = pSheet.y * (1 - morphEased) + sy * morphEased;
            const hw = (drawW / 2) * pSheet.scale * (1 - morphEased) + (sphereTileW / 2) * persp * morphEased;
            const hh = (drawH / 2) * pSheet.scale * (1 - morphEased) + (sphereTileH / 2) * persp * morphEased;

            if (morphEased < 0.5 || rot.z > -0.15) {
              hits.push({
                x: hx,
                y: hy,
                hw,
                hh,
                z: morphEased < 0.5 ? pSheet.height : rot.z,
                index: idx,
                slot: assignedSlot >= 0 ? assignedSlot : idx % sphereCount,
                col,
                row,
              });
            }
          }
        }
      } else {
        for (let slot = 0; slot < sphereCount; slot += 1) {
          const idx = slot % n;
          const item = list[idx]!;
          const aCol = idx % atlas.cols;
          const aRow = Math.floor(idx / atlas.cols);
          const rawPt = points[slot] ?? { x: 0, y: 0, z: 1 };
          const rot = quatRotateVec3(rawPt, s.quat);
          const isSel = selId === item.id;
          const isHov = s.hoverIndex === idx;
          const copy = nearestCopy(idx);
          const seed = (slot * 0.6180339887) % 1;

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
            seed,
          });

          if (rot.z > -0.15) {
            const persp = focal / Math.max(40, camZ - rot.z * sphereR);
            hits.push({
              x: rot.x * sphereR * persp,
              y: -rot.y * sphereR * persp,
              hw: (sphereTileW / 2) * persp,
              hh: (sphereTileH / 2) * persp,
              z: rot.z,
              index: idx,
              slot,
              col: 0,
              row: 0,
            });
          }
        }
      }

      s.hits = hits;

      let frontIdx: number | null = null;
      if (morphEased < 0.5) {
        const crest = nearestCell(s.offsetX, s.offsetY, p.cellW, p.cellH, p.layout);
        frontIdx = tileAt(crest.col, crest.row, n, p.cellW, p.cellH);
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
          cellW: drawW,
          cellH: drawH,
          morph: morphEased,
          sphereRadius: sphereR,
          sphereTileW,
          sphereTileH,
          velX: s.smoothVelX,
          velY: s.smoothVelY,
          focusBlend: s.focusBlend,
          elasticity: reducedRef.current ? 0 : p.elasticity,
          edgeCurl: reducedRef.current ? 0 : p.edgeCurl,
          dispersion: reducedRef.current ? 0 : p.dispersion,
          lighting: p.lighting,
          cornerRadius: p.cornerRadius,
          shapeMode: TILE_SHAPE_INDEX[p.tileShape],
          time: s.time,
          ditherMode: effectRef.current === "dither" ? 1 : 0,
          glassMode: effectRef.current === "glass" ? 1 : 0,
          uvCellW,
          uvCellH,
          bg,
          accent,
        });
      } else {
        const ctx2d = canvas.getContext("2d");
        if (ctx2d && W > 0 && H > 0) {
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
            clipShape2d(ctx2d, x, y, h.hw * 2, h.hh * 2, p.tileShape);
            ctx2d.drawImage(atlas.canvas, sx, sy, atlas.cellW, atlas.cellH, x, y, h.hw * 2, h.hh * 2);
            ctx2d.restore();
          }
        }
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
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
      s.quatGlide = null;
      s.velX = 0;
      s.velY = 0;
      s.dragVelX = 0;
      s.dragVelY = 0;
      s.angVelX = 0;
      s.angVelY = 0;
      s.dragAngX = 0;
      s.dragAngY = 0;
      s.lastDragMoveAt = performance.now();
      moved = 0;
      last = { ...toLocal(e), t: e.timeStamp };
      canvas.style.cursor = "grabbing";
    };

    const onMove = (e: PointerEvent) => {
      const pos = toLocal(e);
      const s = stateRef.current;
      const p = paramsRef.current;
      if (!s.dragging) {
        const h = hitTest(pos);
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
      const dx = (pos.x - last.x) * p.dragSensitivity;
      const dy = (pos.y - last.y) * p.dragSensitivity;
      const dt = Math.max(8, e.timeStamp - last.t) / 1000;
      moved += Math.hypot(pos.x - last.x, pos.y - last.y);

      if (s.morph < 0.5) {
        const lens = lensFor(s.sizeW, s.sizeH, { bulge: p.lensBulge, plateau: p.lensPlateau, cellH: p.cellH });
        const scale = Math.max(0.25, centreScale(lens));
        const stepX = -dx / scale;
        const stepY = -dy / scale;
        s.offsetX += stepX;
        s.offsetY += stepY;
        const instVx = clamp(stepX / dt, -2200, 2200);
        const instVy = clamp(stepY / dt, -2200, 2200);
        s.dragVelX = s.dragVelX * 0.68 + instVx * 0.32;
        s.dragVelY = s.dragVelY * 0.68 + instVy * 0.32;
      } else {
        // Pole-free screen-space trackball rotation around perpendicular axis (dPitch, dYaw, 0)
        const sens = 0.0056;
        const dYaw = dx * sens;
        const dPitch = dy * sens;
        const angle = Math.hypot(dYaw, dPitch);
        if (angle > 1e-6) {
          const dq = quatFromAxisAngle(dPitch / angle, dYaw / angle, 0, angle);
          s.quat = quatNormalize(quatMultiply(dq, s.quat));
        }
        const instAx = clamp(dYaw / dt, -7, 7);
        const instAy = clamp(dPitch / dt, -7, 7);
        s.dragAngX = s.dragAngX * 0.65 + instAx * 0.35;
        s.dragAngY = s.dragAngY * 0.65 + instAy * 0.35;
      }
      s.lastDragMoveAt = performance.now();
      last = { ...pos, t: e.timeStamp };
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
        s.dragVelX = 0;
        s.dragVelY = 0;
        s.angVelX = 0;
        s.angVelY = 0;
        s.dragAngX = 0;
        s.dragAngY = 0;
        const h = hitTest(toLocal(e));
        if (h) {
          const item = itemsRef.current[h.index];
          if (item) {
            if (h.index === s.crestIndex || selectedIdRef.current !== null) {
              callbacksRef.current.onSelect?.(item, h.index);
            }
            void focusOn(h.index, s.morph >= 0.5 ? h.slot : undefined);
          }
        }
      } else if (performance.now() - s.lastDragMoveAt < 80) {
        s.velX = s.dragVelX * 0.85;
        s.velY = s.dragVelY * 0.85;
        s.angVelX = s.dragAngX * 0.85;
        s.angVelY = s.dragAngY * 0.85;
      } else {
        s.velX = 0;
        s.velY = 0;
        s.angVelX = 0;
        s.angVelY = 0;
      }
      s.dragVelX = 0;
      s.dragVelY = 0;
      s.dragAngX = 0;
      s.dragAngY = 0;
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
      const p = paramsRef.current;
      if (p.wheelSensitivity <= 0) return;
      e.preventDefault();
      const s = stateRef.current;
      s.glide = null;
      s.quatGlide = null;
      const k = (e.deltaMode === 1 ? 16 : 1) * p.wheelSensitivity;
      if (s.morph < 0.5) {
        const lens = lensFor(s.sizeW, s.sizeH, { bulge: p.lensBulge, plateau: p.lensPlateau, cellH: p.cellH });
        const scale = Math.max(0.25, centreScale(lens));
        const wx = (e.deltaX * k) / scale;
        const wy = (e.deltaY * k) / scale;
        s.offsetX += wx;
        s.offsetY += wy;
        s.smoothVelX = s.smoothVelX * 0.7 + clamp(wx * 12, -1200, 1200) * 0.3;
        s.smoothVelY = s.smoothVelY * 0.7 + clamp(wy * 12, -1200, 1200) * 0.3;
      } else {
        // Pole-free wheel rolling on the sphere
        const dYaw = -e.deltaX * k * 0.0032;
        const dPitch = -e.deltaY * k * 0.0032;
        const angle = Math.hypot(dYaw, dPitch);
        if (angle > 1e-6) {
          const dq = quatFromAxisAngle(dPitch / angle, dYaw / angle, 0, angle);
          s.quat = quatNormalize(quatMultiply(dq, s.quat));
        }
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
    const p = paramsRef.current;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (s.morph < 0.5) {
        const here = nearestCell(s.offsetX, s.offsetY, p.cellW, p.cellH, p.layout);
        const delta =
          e.key === "ArrowRight" ? [1, 0] : e.key === "ArrowLeft" ? [-1, 0] : e.key === "ArrowUp" ? [0, -1] : [0, 1];
        const nextCell = cellCenter(here.col + delta[0]!, here.row + delta[1]!, p.cellW, p.cellH, p.layout);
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
        // Pole-free directional step roll on the sphere!
        const stepAngle = 0.48;
        const axis: [number, number] =
          e.key === "ArrowRight" ? [0, -1] : e.key === "ArrowLeft" ? [0, 1] : e.key === "ArrowUp" ? [1, 0] : [-1, 0];
        const dq = quatFromAxisAngle(axis[0], axis[1], 0, stepAngle);
        const toQ = quatNormalize(quatMultiply(dq, s.quat));
        if (reducedRef.current) {
          s.quat = toQ;
        } else {
          s.quatGlide = {
            fromQ: s.quat,
            toQ,
            spinTurns: 0,
            duration: 300,
            ease: easeOutCubic,
            start: -1,
          };
        }
        s.dirty = true;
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
      data-layout={layout}
      data-shape={tileShape}
      data-fallback={usingFallback2d ? "canvas2d" : "webgl2"}
      {...effectProps(effect)}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the stage itself takes the arrow keys
      tabIndex={0}
      role="group"
      aria-label={`Spatial ${mode} explorer`}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full overflow-hidden rounded-(--card-radius) border surface-sunken bg-surface-sunken/70 outline-none transition-[border-color,box-shadow] duration-base ease-standard focus-visible:ring-2 focus-visible:ring-ring/60 select-none",
        variant === "bordered"
          ? "border-line-strong shadow-none"
          : variant === "elevated"
            ? "border-line/70 shadow-overlay"
            : "border-line shadow-(--card-shadow)",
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
            <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-line surface-raised bg-surface-raised/85 p-0.5 shadow-sm backdrop-blur-md">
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
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-raised/85 surface-raised px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-md transition-colors press hover:bg-accent disabled:opacity-60"
            >
              <Dices className="size-3.5 text-primary" />
              {spinning ? "Spinning..." : "Random"}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Bottom sticky preview HUD */}
      {showHud && hudItem && hudIdx !== null ? (
        <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
          {renderHud ? (
            <div className="pointer-events-auto">
              {renderHud(hudItem, { index: hudIdx, open: () => onSelect?.(hudItem, hudIdx) })}
            </div>
          ) : (
            <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border border-line surface-raised bg-surface-raised/90 p-2 shadow-lg backdrop-blur-md">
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
                    <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-2xs font-medium text-primary">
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
