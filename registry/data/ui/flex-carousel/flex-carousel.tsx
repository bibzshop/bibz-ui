"use client";

/**
 * FlexCarousel — infinite horizontal card stream flowing through invisible
 * liquid-glass edge distortion (raw WebGL2 + Canvas2D fallback).
 *
 * Clicking a card smoothly centers and expands it while neighboring cards part
 * sideways and the edge-bend refraction melts away. Supports momentum drag,
 * wheel/trackpad scrolling, autoplay, keyboard navigation, and selection.
 *
 * Props: `items`, `flexibility`, `edgeBend`, `velocitySkew`, `dispersion`,
 * `stiffness`, `damping`, `autoplay`, `interval`, `captureWheel`, `height`,
 * `cardWidth`, `gap`, `onChange`, `onSelect`, `selectedIds`, `showControls`,
 * `showCaption`, `variant`, `effect`.
 */
import * as React from "react";

import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { createTileAtlas } from "@/registry/data/lib/spatial-atlas";
import { type CarouselCardInstance, createFlexCarouselWebgl, type FlexCarouselWebgl } from "./webgl";

export interface FlexCarouselItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly image?: string;
  readonly badge?: string;
  readonly meta?: string;
}

export interface FlexCarouselProps<T extends FlexCarouselItem = FlexCarouselItem>
  extends Omit<React.ComponentPropsWithoutRef<"div">, "onSelect" | "onChange"> {
  items: readonly T[];
  /**
   * Overall flex / liquid distortion intensity (`0` = completely rigid & flat,
   * `0.35` = calm balanced flex, `1` = full liquid glass, up to `1.5`).
   * Scales `edgeBend`, `velocitySkew`, and `dispersion` together. Default `0.35`.
   */
  flexibility?: number;
  /** Liquid-glass edge bending multiplier (`0`–`1.5`). Default `1`. */
  edgeBend?: number;
  /** Velocity-reactive drag slant & squash multiplier (`0`–`1.5`). Default `0.65`. */
  velocitySkew?: number;
  /** Chromatic RGB dispersion multiplier at bent edges (`0`–`2`). Default `0.75`. */
  dispersion?: number;
  /** Spring stiffness when settling to the nearest card (`6`–`32`). Default `16`. */
  stiffness?: number;
  /** Spring damping when settling (`4`–`16`). Default `8.5`. */
  damping?: number;
  /** Automatically advance to the next card. Default `false`. */
  autoplay?: boolean;
  /** Autoplay step interval in ms. Default `3600`. */
  interval?: number;
  /** Capture mouse wheel / trackpad scroll over the track. Default `true`. */
  captureWheel?: boolean;
  /** Track height in px or CSS length. Default `420`. */
  height?: number | string;
  /** Base card width in CSS px. Default `220`. */
  cardWidth?: number;
  /** Gap between cards in CSS px. Default `18`. */
  gap?: number;
  /** Fires whenever the centered item index changes. */
  onChange?: (index: number, item: T) => void;
  /** Fires when the focused card's action button is clicked or Enter is pressed while focused. */
  onSelect?: (item: T, index: number) => void;
  /** Optional selection set for DataView integration. */
  selectedIds?: ReadonlySet<string>;
  /** Show top counter & navigation controls. Default `true`. */
  showControls?: boolean;
  /** Show bottom active item caption bar. Default `true`. */
  showCaption?: boolean;
  /** Stage frame treatment. Default `"default"`. */
  variant?: "default" | "bordered" | "elevated";
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

interface HitCard {
  x: number;
  y: number;
  w: number;
  h: number;
  index: number;
  slot: number;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

function readAccentRgb(el: HTMLElement | null): [number, number, number] {
  if (!el || typeof window === "undefined") return [0.45, 0.58, 1];
  try {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext("2d");
    if (!ctx) return [0.45, 0.58, 1];
    const raw = getComputedStyle(el).getPropertyValue("--primary").trim();
    if (!raw) return [0.45, 0.58, 1];
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [(d[0] ?? 100) / 255, (d[1] ?? 140) / 255, (d[2] ?? 255) / 255];
  } catch {
    return [0.45, 0.58, 1];
  }
}

export function FlexCarousel<T extends FlexCarouselItem = FlexCarouselItem>({
  items,
  flexibility = 0.35,
  edgeBend = 1,
  velocitySkew = 0.65,
  dispersion = 0.75,
  stiffness = 16,
  damping = 8.5,
  autoplay = false,
  interval = 3600,
  captureWheel = true,
  height = 420,
  cardWidth = 220,
  gap = 18,
  onChange,
  onSelect,
  selectedIds,
  showControls = true,
  showCaption = true,
  variant = "default",
  effect = "inherit",
  className,
  style,
  ...props
}: FlexCarouselProps<T>) {
  const m = useMotionPreset();
  const resolvedEffect = useActiveEffect(effect);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const webglRef = React.useRef<FlexCarouselWebgl | null>(null);
  const atlasRef = React.useRef<ReturnType<typeof createTileAtlas> | null>(null);

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [focusedSlot, setFocusedSlot] = React.useState<number | null>(null);
  const [playing, setPlaying] = React.useState(autoplay);

  React.useEffect(() => setPlaying(autoplay), [autoplay]);

  const itemsRef = React.useRef(items);
  itemsRef.current = items;
  const selectedIdsRef = React.useRef(selectedIds);
  selectedIdsRef.current = selectedIds;
  const clampNum = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const paramsRef = React.useRef({
    flexibility: clampNum(flexibility, 0, 1.5),
    edgeBend: clampNum(edgeBend, 0, 1.5),
    velocitySkew: clampNum(velocitySkew, 0, 1.5),
    dispersion: clampNum(dispersion, 0, 2),
    stiffness: clampNum(stiffness, 6, 36),
    damping: clampNum(damping, 3.5, 18),
    cardWidth,
    gap,
    captureWheel,
    reduced: m.reduced,
  });
  paramsRef.current = {
    flexibility: clampNum(flexibility, 0, 1.5),
    edgeBend: clampNum(edgeBend, 0, 1.5),
    velocitySkew: clampNum(velocitySkew, 0, 1.5),
    dispersion: clampNum(dispersion, 0, 2),
    stiffness: clampNum(stiffness, 6, 36),
    damping: clampNum(damping, 3.5, 18),
    cardWidth,
    gap,
    captureWheel,
    reduced: m.reduced,
  };
  const callbacksRef = React.useRef({ onChange, onSelect });
  callbacksRef.current = { onChange, onSelect };

  const simRef = React.useRef({
    scroll: 0,
    targetScroll: 0,
    velocity: 0,
    dragVelocity: 0,
    smoothVelocity: 0,
    lastDragMoveAt: 0,
    dragging: false,
    focusedSlot: null as number | null,
    focusBlend: 0,
    activeIdx: 0,
    hits: [] as HitCard[],
    sizeW: 860,
    sizeH: 400,
    dirty: true,
  });

  // Trigger a redraw immediately when visual tuning props change.
  simRef.current.dirty = true;

  const stepBy = React.useCallback((deltaSlots: number) => {
    const s = simRef.current;
    const step = paramsRef.current.cardWidth + paramsRef.current.gap;
    const curSlot = Math.round(s.targetScroll / step);
    const nextSlot = curSlot + deltaSlots;
    s.targetScroll = nextSlot * step;
    if (s.focusedSlot !== null) {
      s.focusedSlot = nextSlot;
      setFocusedSlot(nextSlot);
    }
    s.dirty = true;
  }, []);

  const releaseFocus = React.useCallback(() => {
    simRef.current.focusedSlot = null;
    simRef.current.dirty = true;
    setFocusedSlot(null);
  }, []);

  // Autoplay interval
  React.useEffect(() => {
    if (!playing || focusedSlot !== null || items.length <= 1 || m.reduced) return;
    const id = window.setInterval(
      () => {
        if (!simRef.current.dragging) stepBy(1);
      },
      Math.max(1200, interval),
    );
    return () => window.clearInterval(id);
  }, [playing, focusedSlot, items.length, interval, m.reduced, stepBy]);

  // Atlas build
  React.useEffect(() => {
    atlasRef.current?.dispose();
    if (items.length === 0) {
      atlasRef.current = null;
      return;
    }
    const created = createTileAtlas(
      items,
      () => {
        if (webglRef.current && atlasRef.current) {
          webglRef.current.uploadAtlas(atlasRef.current.info.canvas);
        }
        simRef.current.dirty = true;
      },
      0.76,
    );
    atlasRef.current = created;
    if (webglRef.current) webglRef.current.uploadAtlas(created.info.canvas);
    simRef.current.dirty = true;
    return () => created.dispose();
  }, [items]);

  // WebGL2 init + RAF loop
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const webgl = createFlexCarouselWebgl(canvas);
    webglRef.current = webgl;
    if (webgl && atlasRef.current) webgl.uploadAtlas(atlasRef.current.info.canvas);

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(220, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      simRef.current.sizeW = w;
      simRef.current.sizeH = h;
      simRef.current.dirty = true;
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(stage);

    let rafId = 0;
    let last = performance.now();
    let visible = true;
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true;
            if (visible && !rafId) {
              last = performance.now();
              rafId = requestAnimationFrame(tick);
            }
          })
        : null;
    io?.observe(stage);

    const tick = (now: number) => {
      if (!visible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const s = simRef.current;
      const list = itemsRef.current;
      const n = list.length;
      if (n === 0) return;

      const {
        cardWidth: cw,
        gap: gp,
        flexibility: flex,
        edgeBend: bend,
        velocitySkew: skew,
        dispersion: disp,
        stiffness: stiff,
        damping: damp,
        reduced,
      } = paramsRef.current;
      const step = cw + gp;
      let moving = false;

      // Focus blend animation
      const wantFocus = s.focusedSlot !== null ? 1 : 0;
      if (Math.abs(s.focusBlend - wantFocus) > 0.002) {
        s.focusBlend = reduced ? wantFocus : s.focusBlend + (wantFocus - s.focusBlend) * Math.min(1, dt * 8.5);
        moving = true;
      } else {
        s.focusBlend = wantFocus;
      }

      if (!s.dragging) {
        const diff = s.targetScroll - s.scroll;
        if (Math.abs(diff) > 0.25 || Math.abs(s.velocity) > 3) {
          if (reduced) {
            s.scroll = s.targetScroll;
            s.velocity = 0;
          } else {
            const spring = diff * stiff;
            s.velocity += (spring - s.velocity * damp) * dt;
            s.scroll += s.velocity * dt;
          }
          moving = true;
        } else {
          s.scroll = s.targetScroll;
          s.velocity = 0;
        }
      } else {
        // Decay drag velocity smoothly if pointer pauses mid-drag.
        if (now - s.lastDragMoveAt > 36) {
          s.dragVelocity *= Math.exp(-dt * 14);
        }
        moving = true;
      }

      // Frame-rate-independent visual velocity smoothing so cards never jitter.
      const targetVisVel = reduced ? 0 : s.dragging ? s.dragVelocity : s.velocity;
      const velAlpha = 1 - Math.exp(-dt * 12);
      s.smoothVelocity += (targetVisVel - s.smoothVelocity) * velAlpha;
      if (Math.abs(s.smoothVelocity) > 1.5) {
        moving = true;
      } else {
        s.smoothVelocity = 0;
      }

      if (!moving && !s.dirty) return;
      s.dirty = false;

      const W = s.sizeW;
      const H = s.sizeH;
      const atlas = atlasRef.current?.info;
      if (!atlas) return;

      const baseH = Math.min(H - 88, cw * 1.32);
      const baseW = baseH / 1.32;
      const centerSlot = Math.round(s.scroll / step);
      const activeIdx = mod(centerSlot, n);
      if (activeIdx !== s.activeIdx) {
        s.activeIdx = activeIdx;
        setActiveIndex(activeIdx);
        const activeItem = list[activeIdx];
        if (activeItem) callbacksRef.current.onChange?.(activeIdx, activeItem);
      }

      const halfCount = Math.ceil(W / step / 2) + 2;
      const uvCellW = 1 / atlas.cols;
      const uvCellH = 1 / atlas.rows;
      const cards: CarouselCardInstance[] = [];
      const hits: HitCard[] = [];

      for (let slot = centerSlot - halfCount; slot <= centerSlot + halfCount; slot += 1) {
        const idx = mod(slot, n);
        const item = list[idx]!;
        let x = slot * step - s.scroll;

        const isFocused = s.focusedSlot === slot;
        const fLocal = isFocused ? s.focusBlend : 0;

        // When one card is focused, neighboring cards part outward cleanly!
        if (!isFocused && s.focusBlend > 0.001 && s.focusedSlot !== null) {
          const side = slot > s.focusedSlot ? 1 : -1;
          x += side * (baseW * 0.56) * s.focusBlend;
        }

        const expandScale = 1 + fLocal * 0.34;
        const w = baseW * expandScale;
        const h = baseH * expandScale;
        const y = 10 + fLocal * 6;

        const aCol = idx % atlas.cols;
        const aRow = Math.floor(idx / atlas.cols);
        const sel = selectedIdsRef.current?.has(item.id) ? 1 : 0;

        cards.push({
          x,
          y,
          w,
          h,
          uvX: aCol * uvCellW,
          uvY: aRow * uvCellH,
          focused: fLocal,
          selected: sel,
        });

        hits.push({ x, y: -y, w, h, index: idx, slot });
      }

      s.hits = hits;

      if (webglRef.current) {
        webglRef.current.render(cards, {
          width: W,
          height: H,
          velocity: s.smoothVelocity,
          edgeBend: reduced ? 0 : bend * flex,
          velocitySkew: reduced ? 0 : skew * flex,
          dispersion: reduced ? 0 : disp * flex,
          focusGlobal: s.focusBlend,
          uvCellW,
          uvCellH,
          accent: readAccentRgb(stage),
        });
      } else {
        // Canvas2D fallback
        const ctx2d = canvas.getContext("2d");
        if (ctx2d && W > 0 && H > 0) {
          const dpr = canvas.width / W;
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx2d.clearRect(0, 0, W, H);
          for (let i = 0; i < cards.length; i += 1) {
            const c = cards[i]!;
            const h = hits[i]!;
            const aCol = h.index % atlas.cols;
            const aRow = Math.floor(h.index / atlas.cols);
            ctx2d.drawImage(
              atlas.canvas,
              aCol * atlas.cellW,
              aRow * atlas.cellH,
              atlas.cellW,
              atlas.cellH,
              W / 2 + c.x - c.w / 2,
              H / 2 - c.y - c.h / 2,
              c.w,
              c.h,
            );
          }
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
      ro?.disconnect();
      webgl?.dispose();
      webglRef.current = null;
    };
  }, []);

  // Drag + wheel + click-to-focus
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let lastX = 0;
    let lastT = 0;
    let moved = 0;

    const toLocal = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: e.clientX - r.left - r.width / 2,
        y: e.clientY - r.top - r.height / 2,
      };
    };

    const hitTest = (p: { x: number; y: number }): HitCard | null => {
      for (let i = simRef.current.hits.length - 1; i >= 0; i -= 1) {
        const h = simRef.current.hits[i]!;
        if (Math.abs(p.x - h.x) <= h.w / 2 && Math.abs(p.y - h.y) <= h.h / 2) return h;
      }
      return null;
    };

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const p = toLocal(e);
      const s = simRef.current;
      s.dragging = true;
      s.velocity = 0;
      s.dragVelocity = 0;
      s.lastDragMoveAt = performance.now();
      lastX = p.x;
      lastT = e.timeStamp;
      moved = 0;
      canvas.style.cursor = "grabbing";
    };

    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      const s = simRef.current;
      if (!s.dragging) {
        canvas.style.cursor = hitTest(p) ? "pointer" : "grab";
        return;
      }
      const dx = p.x - lastX;
      const dt = Math.max(8, e.timeStamp - lastT) / 1000;
      moved += Math.abs(dx);
      if (moved > 8 && s.focusedSlot !== null) {
        s.focusedSlot = null;
        setFocusedSlot(null);
      }
      s.scroll -= dx;
      s.targetScroll = s.scroll;
      const instV = Math.max(-2400, Math.min(2400, -dx / dt));
      s.dragVelocity = s.dragVelocity * 0.65 + instV * 0.35;
      s.lastDragMoveAt = performance.now();
      lastX = p.x;
      lastT = e.timeStamp;
      s.dirty = true;
    };

    const onUp = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s.dragging) return;
      s.dragging = false;
      canvas.style.cursor = "grab";
      const step = paramsRef.current.cardWidth + paramsRef.current.gap;

      if (moved < 7) {
        s.velocity = 0;
        const h = hitTest(toLocal(e));
        if (h) {
          if (s.focusedSlot === h.slot) {
            const item = itemsRef.current[h.index];
            if (item) callbacksRef.current.onSelect?.(item, h.index);
          } else {
            s.focusedSlot = h.slot;
            s.targetScroll = h.slot * step;
            setFocusedSlot(h.slot);
          }
        } else if (s.focusedSlot !== null) {
          s.focusedSlot = null;
          setFocusedSlot(null);
        }
      } else {
        const throwVel = performance.now() - s.lastDragMoveAt < 80 ? s.dragVelocity * 0.8 : 0;
        s.velocity = throwVel;
        const projected = s.scroll + throwVel * 0.14;
        s.targetScroll = Math.round(projected / step) * step;
      }
      s.dragVelocity = 0;
      s.dirty = true;
    };

    const onWheel = (e: WheelEvent) => {
      if (!paramsRef.current.captureWheel) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 1) return;
      e.preventDefault();
      const s = simRef.current;
      if (s.focusedSlot !== null) {
        s.focusedSlot = null;
        setFocusedSlot(null);
      }
      const step = paramsRef.current.cardWidth + paramsRef.current.gap;
      s.targetScroll += delta * 0.9;
      s.scroll += delta * 0.35;
      s.velocity = delta * 4;
      // Gently snap after wheel settles
      s.targetScroll = Math.round(s.targetScroll / step) * step;
      s.dirty = true;
    };

    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === "Escape" && focusedSlot !== null) {
      e.preventDefault();
      releaseFocus();
    } else if (e.key === "Enter") {
      const item = items[activeIndex];
      if (item) {
        e.preventDefault();
        if (focusedSlot === null) {
          const step = cardWidth + gap;
          const slot = Math.round(simRef.current.targetScroll / step);
          simRef.current.focusedSlot = slot;
          simRef.current.dirty = true;
          setFocusedSlot(slot);
        } else {
          onSelect?.(item, activeIndex);
        }
      }
    }
  };

  const activeItem = items[activeIndex] ?? null;

  return (
    <div
      ref={stageRef}
      data-slot="flex-carousel"
      data-focused={focusedSlot !== null ? "true" : "false"}
      data-variant={variant}
      {...effectProps(effect)}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the stage itself takes the arrow keys
      tabIndex={0}
      role="group"
      aria-roledescription="carousel"
      aria-label="Flex carousel"
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full overflow-hidden rounded-(--card-radius) border surface-sunken bg-surface-sunken/60 outline-none transition-[border-color,box-shadow] duration-base ease-standard focus-visible:ring-2 focus-visible:ring-ring/60 select-none",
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
          No items in carousel.
        </div>
      ) : (
        <canvas ref={canvasRef} className="block size-full" />
      )}

      {/* Top right controls */}
      {showControls ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
          <span className="pointer-events-auto rounded-full border border-line surface-raised bg-surface-raised/85 px-2.5 py-1 font-mono text-2xs text-muted-foreground backdrop-blur-md">
            {items.length > 0
              ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`
              : "0 / 0"}
          </span>

          <div className="pointer-events-auto flex items-center gap-1">
            {focusedSlot !== null ? (
              <button
                type="button"
                onClick={releaseFocus}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-raised/85 surface-raised px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-md press hover:bg-accent"
              >
                <X className="size-3.5" />
                Close focus
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Pause autoplay" : "Start autoplay"}
              className="flex size-7 items-center justify-center rounded-full border border-line bg-surface-raised/85 surface-raised text-foreground backdrop-blur-md press hover:bg-accent"
            >
              {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Previous card"
              className="flex size-7 items-center justify-center rounded-full border border-line bg-surface-raised/85 surface-raised text-foreground backdrop-blur-md press hover:bg-accent"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Next card"
              className="flex size-7 items-center justify-center rounded-full border border-line bg-surface-raised/85 surface-raised text-foreground backdrop-blur-md press hover:bg-accent"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Bottom caption bar */}
      {showCaption && activeItem ? (
        <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
          <div
            className={cn(
              "pointer-events-auto flex w-full max-w-lg items-center justify-between gap-3 rounded-xl border border-line surface-raised bg-surface-raised/90 px-3.5 py-2 shadow-lg backdrop-blur-md",
              resolvedEffect === "glass" && "fx-glass",
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-foreground">{activeItem.title}</p>
                {activeItem.badge ? (
                  <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 font-mono text-2xs font-medium text-primary">
                    {activeItem.badge}
                  </span>
                ) : null}
              </div>
              {activeItem.subtitle || activeItem.meta ? (
                <p className="truncate text-xs text-muted-foreground">
                  {[activeItem.subtitle, activeItem.meta].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(activeItem, activeIndex)}
                className="inline-flex shrink-0 items-center gap-1 rounded-(--button-radius) bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground press"
              >
                Inspect
                <ArrowUpRight className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
