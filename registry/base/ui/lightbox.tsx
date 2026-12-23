"use client";

/**
 * Lightbox — an image viewer on `dialog`: opens from a thumbnail, previous / next (buttons, arrow
 * keys, swipe), zoom (buttons, a click on the picture, + / − / 0, drag to pan), a caption, a counter and a
 * strip of thumbnails. Gallery is a grid of thumbnails that opens it.
 * Props on Lightbox: `images` (`{ src, alt, caption?, thumbnail? }[]`), `index` / `defaultIndex` /
 * `onIndexChange`, `open` / `defaultOpen` / `onOpenChange`, `loop`.
 * Parts: Lightbox, LightboxTrigger (`index`, `asChild`), LightboxContent (`thumbnails`, `labels`),
 * Gallery (`images`, `columns`: a ready-made grid + lightbox).
 */
import * as React from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/registry/base/ui/dialog";
import { IconButton } from "@/registry/base/ui/icon-button";
import { ChevronLeftIcon, ChevronRightIcon, XIcon, ZoomInIcon, ZoomOutIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export interface LightboxImage {
  src: string;
  alt: string;
  caption?: React.ReactNode;
  /** A smaller file for thumbnails; `src` otherwise. */
  thumbnail?: string;
}

interface LightboxContextValue {
  images: readonly LightboxImage[];
  index: number;
  setIndex: (index: number) => void;
  loop: boolean;
  close: () => void;
}

const LightboxContext = React.createContext<LightboxContextValue | null>(null);

function useLightbox() {
  const ctx = React.useContext(LightboxContext);
  if (!ctx) throw new Error("Lightbox parts must be used inside <Lightbox>.");
  return ctx;
}

function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (value: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const current = value === undefined ? inner : value;
  const set = React.useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

export interface LightboxProps {
  images: readonly LightboxImage[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Next on the last image goes back to the first. */
  loop?: boolean;
  children?: React.ReactNode;
}

function Lightbox({
  images,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  loop = true,
  children,
}: LightboxProps) {
  const [index, setIndex] = useControllable(indexProp, defaultIndex, onIndexChange);
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const ctx = React.useMemo(
    () => ({ images, index, setIndex, loop, close: () => setOpen(false) }),
    [images, index, setIndex, loop, setOpen],
  );
  return (
    <LightboxContext.Provider value={ctx}>
      <Dialog open={open} onOpenChange={setOpen}>
        {children}
      </Dialog>
    </LightboxContext.Provider>
  );
}

/** Opens the lightbox on image `index`. */
function LightboxTrigger({
  index,
  onClick,
  ...props
}: React.ComponentProps<typeof DialogTrigger> & { index?: number }) {
  const { setIndex } = useLightbox();
  return (
    <DialogTrigger
      data-slot="lightbox-trigger"
      onClick={(event) => {
        onClick?.(event);
        if (index !== undefined) setIndex(index);
      }}
      {...props}
    />
  );
}

const ZOOMS = [1, 2, 3] as const;

export interface LightboxContentProps extends React.ComponentProps<typeof DialogContent> {
  /** The strip of thumbnails at the bottom. */
  thumbnails?: boolean;
  labels?: Partial<Record<"previous" | "next" | "close" | "zoomIn" | "zoomOut" | "thumbnails", string>>;
}

function LightboxContent({
  className,
  overlayClassName,
  thumbnails = true,
  labels,
  onKeyDown,
  ...props
}: LightboxContentProps) {
  const { images, index, setIndex, loop, close } = useLightbox();
  const t = {
    previous: "Previous image",
    next: "Next image",
    close: "Close",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    thumbnails: "Images",
    ...labels,
  };
  const count = images.length;
  const image = images[index];
  const [zoom, setZoom] = React.useState(0);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const drag = React.useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    moved: boolean;
    backdrop: boolean;
  } | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const picture = React.useRef<HTMLImageElement>(null);
  const scale = ZOOMS[zoom] ?? 1;
  // Which way the next picture comes from: the side it sits on in the strip.
  const last = React.useRef(index);
  const from = index - last.current;
  React.useEffect(() => {
    last.current = index;
  }, [index]);

  // A new image starts unzoomed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset whenever the image changes.
  React.useEffect(() => {
    setZoom(0);
    setPan({ x: 0, y: 0 });
  }, [index]);

  React.useEffect(() => {
    // The two neighbours load ahead, so that the next picture is there when it is asked for.
    for (const near of [index + 1, index - 1]) {
      const src = images[near]?.src;
      if (src) new Image().src = src;
    }
  }, [index, images]);

  const canPrev = loop ? count > 1 : index > 0;
  const canNext = loop ? count > 1 : index < count - 1;
  const go = (delta: number) => {
    if (count === 0) return;
    const next = index + delta;
    if (loop) setIndex((next + count) % count);
    else if (next >= 0 && next < count) setIndex(next);
  };
  const zoomTo = (level: number) => {
    const next = Math.max(0, Math.min(ZOOMS.length - 1, level));
    setZoom(next);
    if (next === 0) setPan({ x: 0, y: 0 });
  };

  return (
    <DialogContent
      data-slot="lightbox-content"
      showCloseButton={false}
      aria-describedby={undefined}
      // No page behind: nothing competes with the image.
      overlayClassName={cn("bg-background", overlayClassName)}
      className={cn(
        "flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-transparent p-0 shadow-none max-sm:top-0 max-sm:bottom-0 max-sm:max-w-none sm:max-w-none",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const keys: Record<string, () => void> = {
          ArrowLeft: () => go(-1),
          ArrowRight: () => go(1),
          Home: () => setIndex(0),
          End: () => setIndex(count - 1),
          "+": () => zoomTo(zoom + 1),
          "=": () => zoomTo(zoom + 1),
          "-": () => zoomTo(zoom - 1),
          "0": () => zoomTo(0),
        };
        const run = keys[event.key];
        if (run) {
          event.preventDefault();
          run();
        }
      }}
      {...props}
    >
      <DialogTitle className="sr-only">{image?.alt ?? "Image"}</DialogTitle>
      <DialogDescription className="sr-only">{count > 0 ? `Image ${index + 1} of ${count}` : ""}</DialogDescription>

      <div data-slot="lightbox-toolbar" className="flex items-center justify-between gap-2 p-3">
        <span className="px-1.5 text-sm font-medium text-muted-foreground tabular-nums">
          {count > 0 ? `${index + 1} / ${count}` : null}
        </span>
        <div className="flex items-center gap-1">
          <IconButton
            label={t.zoomOut}
            variant="ghost"
            size="sm"
            disabled={zoom === 0}
            onClick={() => zoomTo(zoom - 1)}
          >
            <ZoomOutIcon />
          </IconButton>
          <IconButton
            label={t.zoomIn}
            variant="ghost"
            size="sm"
            disabled={zoom === ZOOMS.length - 1}
            onClick={() => zoomTo(zoom + 1)}
          >
            <ZoomInIcon />
          </IconButton>
          <LightboxClose label={t.close} />
        </div>
      </div>

      <div
        data-slot="lightbox-stage"
        className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden px-2 sm:px-16"
        onPointerDown={(event) => {
          if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            panX: pan.x,
            panY: pan.y,
            moved: false,
            backdrop: event.target === event.currentTarget,
          };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (!d) return;
          const dx = event.clientX - d.x;
          const dy = event.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
          if (scale > 1) setPan({ x: d.panX + dx / scale, y: d.panY + dy / scale });
          // Unzoomed, the picture follows the finger, with resistance where there is nothing more to see.
          else if (picture.current) {
            const free = dx < 0 ? canNext : canPrev;
            picture.current.style.translate = `${free ? dx : dx * 0.2}px ${Math.max(0, dy)}px`;
          }
        }}
        onPointerUp={(event) => {
          const d = drag.current;
          drag.current = null;
          setDragging(false);
          if (picture.current) picture.current.style.translate = "";
          if (!d) return;
          // A click on the picture does what its cursor says: closer, then back.
          if (!d.moved && !d.backdrop) return zoomTo(scale > 1 ? 0 : 1);
          if (scale > 1) return;
          const dx = event.clientX - d.x;
          const dy = event.clientY - d.y;
          // A swipe when not zoomed: sideways to change, down to close; a plain click beside the image closes too.
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
          else if (dy > 90) close();
          else if (!d.moved && d.backdrop) close();
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
          if (picture.current) picture.current.style.translate = "";
        }}
      >
        {image ? (
          <img
            key={image.src}
            ref={picture}
            src={image.src}
            alt={image.alt}
            draggable={false}
            data-zoomed={scale > 1 || undefined}
            data-dragging={dragging || undefined}
            className={cn(
              "max-h-full max-w-full animate-in cursor-zoom-in rounded-[min(var(--card-radius),1rem)] object-contain transition-[transform,translate] duration-base ease-emphasized select-none fade-in-0 motion-reduced:animate-none motion-reduced:transition-none data-dragging:transition-none data-zoomed:cursor-grab data-zoomed:data-dragging:cursor-grabbing",
              from > 0 && "slide-in-from-right-8",
              from < 0 && "slide-in-from-left-8",
            )}
            style={{
              transform: `scale(${scale}) translate(${pan.x}px, ${pan.y}px)`,
            }}
          />
        ) : null}
        {count > 1 ? (
          <>
            <IconButton
              label={t.previous}
              variant="secondary"
              className="absolute top-1/2 left-3 -translate-y-1/2 max-sm:hidden"
              disabled={!canPrev}
              onClick={() => go(-1)}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              label={t.next}
              variant="secondary"
              className="absolute top-1/2 right-3 -translate-y-1/2 max-sm:hidden"
              disabled={!canNext}
              onClick={() => go(1)}
            >
              <ChevronRightIcon />
            </IconButton>
          </>
        ) : null}
      </div>

      <div data-slot="lightbox-footer" className="flex flex-col items-center gap-3 p-3">
        {image?.caption ? (
          <p data-slot="lightbox-caption" className="max-w-prose px-3 text-center text-sm text-pretty text-foreground">
            {image.caption}
          </p>
        ) : null}
        {thumbnails && count > 1 ? (
          <div
            data-slot="lightbox-thumbnails"
            role="group"
            aria-label={t.thumbnails}
            className="relative flex max-w-full scroll-fade-x gap-1.5 overflow-x-auto p-1.5 [scrollbar-width:none]"
          >
            <SelectionMark
              data-slot="lightbox-indicator"
              active='[aria-current="true"]'
              className="z-10 rounded-(--nav-radius) ring-2 ring-primary ring-offset-2 ring-offset-background"
            />
            {images.map((img, i) => (
              <button
                key={img.src}
                type="button"
                aria-label={img.alt}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className="size-12 shrink-0 overflow-hidden rounded-(--nav-radius) opacity-55 outline-none transition-opacity duration-fast hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=true]:opacity-100"
              >
                <img src={img.thumbnail ?? img.src} alt="" className="size-full object-cover" draggable={false} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </DialogContent>
  );
}

function LightboxClose({ label = "Close" }: { label?: string }) {
  return (
    <DialogClose asChild>
      <IconButton label={label} variant="ghost" size="sm">
        <XIcon />
      </IconButton>
    </DialogClose>
  );
}

export interface GalleryProps extends Omit<React.ComponentProps<"div">, "children"> {
  images: readonly LightboxImage[];
  /** Columns from the `sm` breakpoint (two below). */
  columns?: 2 | 3 | 4 | 5 | 6;
  /** Thumbnails' shape. */
  aspect?: "square" | "video" | "auto";
  thumbnails?: boolean;
  /** Material surface effect modifier applied to the lightbox overlay. */
  effect?: EffectProp;
}

/** A grid of thumbnails; each opens the lightbox on its image. */
function Gallery({
  images,
  columns = 3,
  aspect = "square",
  thumbnails,
  effect,
  className,
  style,
  ...props
}: GalleryProps) {
  return (
    <Lightbox images={images}>
      <div
        data-slot="gallery"
        className={cn("grid grid-cols-2 gap-2 sm:grid-cols-(--gallery-columns)", className)}
        style={{ "--gallery-columns": `repeat(${columns}, minmax(0, 1fr))`, ...style } as React.CSSProperties}
        {...props}
      >
        {images.map((image, i) => (
          <LightboxTrigger
            key={image.src}
            index={i}
            aria-label={image.alt}
            className="group/thumb cursor-zoom-in overflow-hidden rounded-(--card-radius) bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <img
              src={image.thumbnail ?? image.src}
              alt=""
              loading="lazy"
              className={cn(
                "size-full object-cover transition-transform duration-slow ease-standard group-hover/thumb:scale-103 motion-reduced:transition-none",
                aspect === "square" && "aspect-square",
                aspect === "video" && "aspect-video",
              )}
            />
          </LightboxTrigger>
        ))}
      </div>
      <LightboxContent thumbnails={thumbnails} effect={effect} />
    </Lightbox>
  );
}

export { Gallery, Lightbox, LightboxClose, LightboxContent, LightboxTrigger };
