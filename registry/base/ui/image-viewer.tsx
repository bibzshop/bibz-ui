"use client";

/**
 * ImageViewer — interactive precision media inspector supporting single images
 * and thumbnail-strip galleries, smooth 1x–4x zoom & pointer drag-to-pan, a
 * cursor-following magnifying loupe lens with crosshair, a frosted glass HUD
 * toolbar, optional media effect modes (`showMediaModes`: Auto / Original / Dither / Glass),
 * and a fullscreen dialog modal.
 *
 * Props: `src`, `alt`, `title`, `caption`, `metadata`, `images`, `index`,
 * `defaultIndex`, `onIndexChange`, `minZoom`, `maxZoom`, `zoomStep`,
 * `loupeZoom`, `loupeSize`, `effect`, `aspectRatio`, `showThumbnails`,
 * `allowFullscreen`, `className`.
 */
import { motion } from "motion/react";
import * as React from "react";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/base/ui/dialog";
import { PICTURE_IMAGE_CLASS, PictureMarks } from "@/registry/base/ui/picture";
import { ChevronLeft, ChevronRight, Crosshair, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { DitherImage } from "@/registry/fx/ui/dither-image";

export interface ImageViewerItem {
  /** Image URL or inline SVG/data URI. */
  src: string;
  /** Accessible alternative text. */
  alt: string;
  /** Optional title displayed in the inspector header / fullscreen dialog. */
  title?: string;
  /** Optional descriptive caption. */
  caption?: React.ReactNode;
  /** Optional technical metadata key-value pairs or tags. */
  metadata?: Record<string, string> | string[];
}

export type ImageViewerMediaMode = "auto" | "original" | "dither" | "glass";

export interface ImageViewerProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> {
  /** Single image source (used when `images` is not provided). */
  src?: string;
  /** Accessible alternative text for single-image mode. */
  alt?: string;
  /** Optional title for single-image mode. */
  title?: string;
  /** Optional caption for single-image mode. */
  caption?: React.ReactNode;
  /** Optional metadata tags or key-value map for single-image mode. */
  metadata?: Record<string, string> | string[];
  /** Gallery items array. Renders a thumbnail filmstrip when length > 1. */
  images?: ImageViewerItem[];
  /** Controlled active gallery index. */
  index?: number;
  /** Initial active gallery index. Default `0`. */
  defaultIndex?: number;
  /** Callback fired when active gallery index changes. */
  onIndexChange?: (index: number) => void;
  /** Minimum zoom level. Default `1`. */
  minZoom?: number;
  /** Maximum zoom level. Default `4`. */
  maxZoom?: number;
  /** Zoom increment per toolbar click or wheel notch. Default `0.5`. */
  zoomStep?: number;
  /** Initial zoom level. Default `1`. */
  defaultZoom?: number;
  /** Magnification factor for the circular loupe lens. Default `2.5`. */
  loupeZoom?: number;
  /** Diameter in px of the circular loupe lens. Default `148`. */
  loupeSize?: number;
  /** Material effect modifier resolved via `useActiveEffect(effect)`. Default `"inherit"`. */
  effect?: EffectProp;
  /** Media rendering mode at first. Default `"auto"`. */
  defaultMediaMode?: ImageViewerMediaMode;
  /** Let people switch the media rendering mode from the image itself. Default `false`. */
  showMediaModes?: boolean;
  /** CSS aspect-ratio for the inline viewport stage. Default `"16 / 10"`. */
  aspectRatio?: string;
  /** Show thumbnail filmstrip when multiple images are passed. Default `true`. */
  showThumbnails?: boolean;
  /** Allow opening the fullscreen dialog modal. Default `true`. */
  allowFullscreen?: boolean;
}

const MEDIA_MODES: readonly { value: ImageViewerMediaMode; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "original", label: "Original" },
  { value: "dither", label: "Dither" },
  { value: "glass", label: "Glass" },
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function formatMetadata(meta: Record<string, string> | string[] | undefined): { key?: string; value: string }[] {
  if (!meta) return [];
  if (Array.isArray(meta)) return meta.map((value) => ({ value }));
  return Object.entries(meta).map(([key, value]) => ({ key, value }));
}

interface LoupeState {
  active: boolean;
  x: number;
  y: number;
  nx: number;
  ny: number;
  width: number;
  height: number;
}

interface ViewerStageProps {
  item: ImageViewerItem;
  itemCount: number;
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  zoom: number;
  minZoom: number;
  maxZoom: number;
  zoomStep: number;
  onZoomChange: (next: number) => void;
  pan: { x: number; y: number };
  onPanChange: (next: { x: number; y: number }) => void;
  onReset: () => void;
  loupeEnabled: boolean;
  onToggleLoupe: () => void;
  loupeZoom: number;
  loupeSize: number;
  mediaMode: ImageViewerMediaMode;
  showMediaModes: boolean;
  onMediaModeChange: (next: ImageViewerMediaMode) => void;
  useDither: boolean;
  useGlassFrame: boolean;
  allowFullscreen: boolean;
  isFullscreen?: boolean;
  onOpenFullscreen?: () => void;
  aspectRatio?: string;
}

function ViewerStage({
  item,
  itemCount,
  activeIndex,
  onPrev,
  onNext,
  zoom,
  minZoom,
  maxZoom,
  zoomStep,
  onZoomChange,
  pan,
  onPanChange,
  onReset,
  loupeEnabled,
  onToggleLoupe,
  loupeZoom,
  loupeSize,
  mediaMode,
  showMediaModes,
  onMediaModeChange,
  useDither,
  useGlassFrame,
  allowFullscreen,
  isFullscreen = false,
  onOpenFullscreen,
  aspectRatio,
}: ViewerStageProps) {
  const m = useMotionPreset();
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const dragRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [loupe, setLoupe] = React.useState<LoupeState>({
    active: false,
    x: 0,
    y: 0,
    nx: 0.5,
    ny: 0.5,
    width: 640,
    height: 400,
  });

  const clampPan = React.useCallback((x: number, y: number, targetZoom: number) => {
    if (targetZoom <= 1) return { x: 0, y: 0 };
    const rect = stageRef.current?.getBoundingClientRect();
    const maxX = rect ? ((targetZoom - 1) * rect.width) / 2 : 240;
    const maxY = rect ? ((targetZoom - 1) * rect.height) / 2 : 160;
    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
  }, []);

  // Pinch, or Ctrl/⌘ + wheel, always zooms. A plain wheel zooms once the image is enlarged (or in
  // fullscreen) and scrolls the page otherwise. Not a React handler: those cannot stop the scroll.
  const onWheel = React.useEffectEvent((event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey && zoom <= minZoom && !isFullscreen) return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? zoomStep * 0.5 : -zoomStep * 0.5;
    const next = clamp(Math.round((zoom + delta) * 100) / 100, minZoom, maxZoom);
    onZoomChange(next);
    if (next <= 1) onPanChange({ x: 0, y: 0 });
    else onPanChange(clampPan(pan.x, pan.y, next));
  });
  React.useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, []);

  const handleDoubleClick = () => {
    if (zoom > minZoom + 0.05) {
      onReset();
    } else {
      onZoomChange(Math.min(maxZoom, 2.5));
    }
  };

  const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (zoom <= 1 || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-viewer-hud='true']")) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setDragging(true);
  };

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (loupeEnabled && rect && rect.width > 0 && rect.height > 0) {
      const x = clamp(event.clientX - rect.left, 0, rect.width);
      const y = clamp(event.clientY - rect.top, 0, rect.height);
      const onHud = Boolean((event.target as HTMLElement).closest("[data-viewer-hud='true']"));
      setLoupe({
        active: !onHud,
        x,
        y,
        nx: x / rect.width,
        ny: y / rect.height,
        width: rect.width,
        height: rect.height,
      });
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    onPanChange(clampPan(drag.originX + dx, drag.originY + dy, zoom));
  };

  const handlePointerUp: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handlePointerLeave = () => {
    if (loupe.active) setLoupe((prev) => ({ ...prev, active: false }));
    if (dragging) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      onZoomChange(clamp(Math.round((zoom + zoomStep) * 100) / 100, minZoom, maxZoom));
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      const next = clamp(Math.round((zoom - zoomStep) * 100) / 100, minZoom, maxZoom);
      onZoomChange(next);
      if (next <= 1) onPanChange({ x: 0, y: 0 });
    } else if (event.key === "0") {
      event.preventDefault();
      onReset();
    } else if (event.key.toLowerCase() === "l") {
      event.preventDefault();
      onToggleLoupe();
    } else if (event.key === "ArrowLeft" && itemCount > 1) {
      event.preventDefault();
      onPrev();
    } else if (event.key === "ArrowRight" && itemCount > 1) {
      event.preventDefault();
      onNext();
    }
  };

  const isResettable = zoom !== minZoom || pan.x !== 0 || pan.y !== 0;

  return (
    <div
      ref={stageRef}
      data-slot="image-viewer-stage"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard-controllable zoom/pan image inspector stage.
      tabIndex={0}
      role="region"
      aria-label={`Image inspector: ${item.title ?? item.alt}`}
      onDoubleClick={handleDoubleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      style={isFullscreen ? undefined : { aspectRatio }}
      className={cn(
        "group relative isolate w-full select-none overflow-hidden bg-surface-sunken surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-ring",
        (zoom > 1 || loupeEnabled) && "touch-none",
        isFullscreen
          ? "h-[68dvh] min-h-80 rounded-(--radius-lg) border border-line"
          : "rounded-[max(4px,calc(var(--card-radius)-0.5rem))]",
        useGlassFrame && "p-2",
        loupeEnabled && "cursor-crosshair",
        !loupeEnabled && zoom > 1 && (dragging ? "cursor-grabbing" : "cursor-grab"),
        !loupeEnabled && zoom <= 1 && "cursor-zoom-in",
      )}
    >
      <div
        className={cn(
          "relative size-full overflow-hidden bg-surface-sunken surface-sunken",
          useGlassFrame && "rounded-(--radius-md) border border-foreground/15",
        )}
      >
        <motion.div
          data-slot="image-viewer-canvas"
          animate={{ x: pan.x, y: pan.y, scale: zoom }}
          transition={dragging || m.reduced ? { duration: 0 } : m.spring.snappy}
          className="size-full origin-center"
        >
          {useDither ? (
            <DitherImage
              src={item.src}
              alt={item.alt}
              active
              mode="dot"
              tone="duotone"
              cellSize={4}
              className="size-full rounded-none border-0"
            />
          ) : (
            <img
              src={item.src}
              alt={item.alt}
              data-dither-raw={mediaMode === "original" ? "true" : undefined}
              draggable={false}
              className="block size-full object-cover"
            />
          )}
        </motion.div>

        {/* Glass frame specular rim highlight */}
        {useGlassFrame ? (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px"
              style={{
                background:
                  "linear-gradient(90deg, transparent 8%, color-mix(in oklab, var(--foreground) 55%, transparent) 50%, transparent 92%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in oklab, var(--foreground) 14%, transparent) 0%, transparent 36%, color-mix(in oklab, var(--primary) 8%, transparent) 100%)",
              }}
            />
          </>
        ) : null}
      </div>

      {/* Magnifying loupe lens overlay */}
      {loupeEnabled && loupe.active ? (
        <div
          aria-hidden="true"
          data-slot="image-viewer-loupe"
          style={{
            width: loupeSize,
            height: loupeSize,
            left: clamp(loupe.x - loupeSize / 2, 8, Math.max(8, loupe.width - loupeSize - 8)),
            top: clamp(loupe.y - loupeSize / 2, 8, Math.max(8, loupe.height - loupeSize - 8)),
          }}
          className="pointer-events-none absolute z-30 overflow-hidden rounded-full border border-line-strong bg-surface-sunken surface-sunken shadow-floating ring-2 ring-primary/45"
        >
          <img
            src={item.src}
            alt=""
            data-dither-raw="true"
            draggable={false}
            style={{
              width: loupe.width * loupeZoom,
              height: loupe.height * loupeZoom,
              maxWidth: "none",
              transform: `translate(${-loupe.nx * loupe.width * loupeZoom + loupeSize / 2}px, ${-loupe.ny * loupe.height * loupeZoom + loupeSize / 2}px)`,
            }}
            className="block object-cover"
          />
          {/* Precision hairline crosshair */}
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-primary/55" />
          <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-primary/55" />
          <div className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary bg-background/40" />
          <span className="fx-glass absolute bottom-2 left-1/2 -translate-x-1/2 rounded-pill border border-line px-1.5 py-0.5 text-2xs font-medium tabular-nums text-foreground">
            {loupeZoom.toFixed(1)}×
          </span>
        </div>
      ) : null}

      {/* Top HUD: index counter + media mode switcher */}
      <div
        data-viewer-hud="true"
        className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          {itemCount > 1 ? (
            <span className="fx-glass inline-flex items-center rounded-pill border border-line px-2.5 py-1 text-xs font-medium tabular-nums text-foreground">
              {activeIndex + 1} / {itemCount}
            </span>
          ) : null}
          {item.title ? (
            <span className="fx-glass hidden max-w-48 truncate rounded-pill border border-line px-2.5 py-1 text-xs font-medium text-foreground sm:inline-flex">
              {item.title}
            </span>
          ) : null}
        </div>

        {showMediaModes ? (
          <div
            role="group"
            aria-label="Media render mode"
            className="fx-glass pointer-events-auto inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-pill border border-line p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {MEDIA_MODES.map((opt) => {
              const active = mediaMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onMediaModeChange(opt.value)}
                  className={cn(
                    "rounded-pill px-2 py-1 text-2xs font-medium transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Gallery prev/next floating buttons */}
      {itemCount > 1 ? (
        <>
          <button
            type="button"
            data-viewer-hud="true"
            aria-label="Previous image"
            onClick={onPrev}
            className="fx-glass absolute top-1/2 left-3 z-20 flex size-8 -translate-y-1/2 items-center justify-center rounded-pill border border-line text-foreground press outline-none pointer-coarse:size-10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            data-viewer-hud="true"
            aria-label="Next image"
            onClick={onNext}
            className="fx-glass absolute top-1/2 right-3 z-20 flex size-8 -translate-y-1/2 items-center justify-center rounded-pill border border-line text-foreground press outline-none pointer-coarse:size-10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-4" />
          </button>
        </>
      ) : null}

      {/* Bottom floating frosted glass HUD toolbar */}
      <div
        data-viewer-hud="true"
        data-slot="image-viewer-toolbar"
        className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center"
      >
        <div className="fx-glass pointer-events-auto inline-flex items-center gap-0.5 rounded-pill border border-line px-1.5 py-1">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= minZoom}
            onClick={() => {
              const next = clamp(Math.round((zoom - zoomStep) * 100) / 100, minZoom, maxZoom);
              onZoomChange(next);
              if (next <= 1) onPanChange({ x: 0, y: 0 });
            }}
            className="relative flex size-7 items-center justify-center rounded-pill text-foreground outline-none transition-colors duration-fast pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0 hover:bg-accent disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ZoomOut className="size-3.5" />
          </button>

          <span aria-live="polite" className="min-w-10 text-center text-xs font-medium tabular-nums text-foreground">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom >= maxZoom}
            onClick={() => onZoomChange(clamp(Math.round((zoom + zoomStep) * 100) / 100, minZoom, maxZoom))}
            className="relative flex size-7 items-center justify-center rounded-pill text-foreground outline-none transition-colors duration-fast pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0 hover:bg-accent disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ZoomIn className="size-3.5" />
          </button>

          <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-line" />

          <button
            type="button"
            aria-label="Reset view"
            disabled={!isResettable}
            onClick={onReset}
            className="relative flex size-7 items-center justify-center rounded-pill text-foreground outline-none transition-colors duration-fast pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0 hover:bg-accent disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw className="size-3.5" />
          </button>

          <button
            type="button"
            aria-label="Toggle magnifying loupe"
            aria-pressed={loupeEnabled}
            onClick={onToggleLoupe}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-pill px-2 text-xs font-medium outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-ring",
              loupeEnabled ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent",
            )}
          >
            <Crosshair className="size-3.5" />
            <span className="hidden sm:inline">Loupe</span>
          </button>

          {allowFullscreen && !isFullscreen && onOpenFullscreen ? (
            <>
              <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-line" />
              <button
                type="button"
                aria-label="Open fullscreen inspector"
                onClick={onOpenFullscreen}
                className="relative flex size-7 items-center justify-center rounded-pill text-foreground outline-none transition-colors duration-fast pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Maximize2 className="size-3.5" />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ImageViewer({
  src,
  alt = "",
  title,
  caption,
  metadata,
  images,
  index,
  defaultIndex = 0,
  onIndexChange,
  minZoom = 1,
  maxZoom = 4,
  zoomStep = 0.5,
  defaultZoom = 1,
  loupeZoom = 2.5,
  loupeSize = 148,
  effect = "inherit",
  defaultMediaMode = "auto",
  showMediaModes = false,
  aspectRatio = "16 / 10",
  showThumbnails = true,
  allowFullscreen = true,
  className,
  ...props
}: ImageViewerProps) {
  const resolvedEffect = useActiveEffect(effect);

  const items = React.useMemo<ImageViewerItem[]>(() => {
    if (images && images.length > 0) return images;
    if (src) return [{ src, alt, title, caption, metadata }];
    return [];
  }, [images, src, alt, title, caption, metadata]);

  const [internalIndex, setInternalIndex] = React.useState(defaultIndex);
  const rawIndex = index !== undefined ? index : internalIndex;
  const activeIndex = items.length > 0 ? clamp(rawIndex, 0, items.length - 1) : 0;

  const [zoom, setZoom] = React.useState(() => clamp(defaultZoom, minZoom, maxZoom));
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [loupeEnabled, setLoupeEnabled] = React.useState(false);
  const [mediaMode, setMediaMode] = React.useState<ImageViewerMediaMode>(defaultMediaMode);
  const [fullscreenOpen, setFullscreenOpen] = React.useState(false);

  const selectIndex = React.useCallback(
    (next: number) => {
      if (items.length === 0) return;
      const wrapped = ((next % items.length) + items.length) % items.length;
      if (index === undefined) setInternalIndex(wrapped);
      onIndexChange?.(wrapped);
      setZoom(minZoom);
      setPan({ x: 0, y: 0 });
    },
    [items.length, index, onIndexChange, minZoom],
  );

  const handleReset = React.useCallback(() => {
    setZoom(minZoom);
    setPan({ x: 0, y: 0 });
  }, [minZoom]);

  const activeItem = items[activeIndex];
  if (!activeItem) return null;

  const useDither = mediaMode === "dither" || (mediaMode === "auto" && resolvedEffect === "dither");
  const useGlassFrame = mediaMode === "glass" || (mediaMode === "auto" && resolvedEffect === "glass");
  const metaItems = formatMetadata(activeItem.metadata);

  return (
    <div
      data-slot="image-viewer"
      data-media-mode={mediaMode}
      data-zoom={zoom}
      {...effectProps(effect)}
      className={cn(
        "flex w-full flex-col gap-3 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-2 shadow-(--card-shadow)",
        effectClass(resolvedEffect),
        className,
      )}
      {...props}
    >
      <ViewerStage
        item={activeItem}
        itemCount={items.length}
        activeIndex={activeIndex}
        onPrev={() => selectIndex(activeIndex - 1)}
        onNext={() => selectIndex(activeIndex + 1)}
        zoom={zoom}
        minZoom={minZoom}
        maxZoom={maxZoom}
        zoomStep={zoomStep}
        onZoomChange={setZoom}
        pan={pan}
        onPanChange={setPan}
        onReset={handleReset}
        loupeEnabled={loupeEnabled}
        onToggleLoupe={() => setLoupeEnabled((v) => !v)}
        loupeZoom={loupeZoom}
        loupeSize={loupeSize}
        mediaMode={mediaMode}
        showMediaModes={showMediaModes}
        onMediaModeChange={setMediaMode}
        useDither={useDither}
        useGlassFrame={useGlassFrame}
        allowFullscreen={allowFullscreen}
        onOpenFullscreen={() => setFullscreenOpen(true)}
        aspectRatio={aspectRatio}
      />

      {/* Caption & metadata bar */}
      {activeItem.caption || metaItems.length > 0 ? (
        <div
          data-slot="image-viewer-meta"
          className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground"
        >
          {activeItem.caption ? (
            <div className="min-w-0 text-pretty text-foreground">{activeItem.caption}</div>
          ) : (
            <span />
          )}
          {metaItems.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              {metaItems.map((entry, idx) => (
                <span key={entry.key ?? `${entry.value}-${idx}`} className="inline-flex items-baseline gap-1">
                  {entry.key ? <span>{entry.key}</span> : null}
                  <span className="text-foreground">{entry.value}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Sleek thumbnail filmstrip */}
      {showThumbnails && items.length > 1 ? (
        <div
          data-slot="image-viewer-filmstrip"
          role="group"
          aria-label="Thumbnails"
          className="relative -m-1 flex items-center gap-2 overflow-x-auto p-1"
        >
          {/* A frame around the one on the stage: it travels from thumbnail to thumbnail. */}
          <SelectionMark
            active="[aria-current]"
            className="pointer-events-none z-10 rounded-[max(4px,calc(var(--card-radius)-0.5rem))] ring-2 ring-primary ring-offset-2 ring-offset-surface-raised"
          />
          {items.map((entry, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={`${entry.alt}-${idx}`}
                type="button"
                aria-current={selected || undefined}
                aria-label={entry.title ?? entry.alt}
                onClick={() => selectIndex(idx)}
                className={cn(
                  "relative h-12 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[max(4px,calc(var(--card-radius)-0.5rem))] bg-muted outline-none transition-opacity duration-fast focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  !selected && "opacity-60 hover:opacity-100",
                )}
              >
                <img
                  src={entry.src}
                  alt=""
                  data-dither-raw={mediaMode === "original" ? "true" : undefined}
                  className={cn("block size-full object-cover", mediaMode !== "original" && PICTURE_IMAGE_CLASS)}
                />
                {mediaMode === "original" ? null : <PictureMarks />}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Fullscreen dialog modal */}
      {allowFullscreen ? (
        <Dialog open={fullscreenOpen} onOpenChange={setFullscreenOpen}>
          <DialogContent className="gap-3 p-4 sm:max-w-5xl">
            <div className="pr-8">
              <DialogTitle className="text-base">{activeItem.title ?? activeItem.alt}</DialogTitle>
              <DialogDescription className="text-xs">
                {typeof activeItem.caption === "string"
                  ? activeItem.caption
                  : "Press + or - to zoom, drag to move, L for the loupe."}
              </DialogDescription>
            </div>

            <ViewerStage
              item={activeItem}
              itemCount={items.length}
              activeIndex={activeIndex}
              onPrev={() => selectIndex(activeIndex - 1)}
              onNext={() => selectIndex(activeIndex + 1)}
              zoom={zoom}
              minZoom={minZoom}
              maxZoom={maxZoom}
              zoomStep={zoomStep}
              onZoomChange={setZoom}
              pan={pan}
              onPanChange={setPan}
              onReset={handleReset}
              loupeEnabled={loupeEnabled}
              onToggleLoupe={() => setLoupeEnabled((v) => !v)}
              loupeZoom={loupeZoom}
              loupeSize={loupeSize}
              mediaMode={mediaMode}
              showMediaModes={showMediaModes}
              onMediaModeChange={setMediaMode}
              useDither={useDither}
              useGlassFrame={useGlassFrame}
              allowFullscreen={false}
              isFullscreen
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
