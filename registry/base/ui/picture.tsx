"use client";
/**
 * Picture — an image that wears the page's render. On a page in dots a photo is drawn in dots, in
 * pixels it is squares, in dither one bit, and so on; on a plain page it is an `<img>` and nothing else.
 *
 *   <Picture src={photo} alt="Harbour at dusk" ratio={16 / 9} />
 *   <Picture src={photo} alt="Harbour at dusk" tone="color" reveal />
 *   <Picture src={logo} alt="Halden" fit="contain" render="plain" />
 *
 * Parts: Picture (`render`, `tone` ink | color, `fit`, `ratio`, `radius`, `reveal`), and PictureMarks, the
 * drawing alone, for a component that already has its `<img>`: put it right after the image, in the
 * same `relative` box, and give the image `PICTURE_IMAGE_CLASS`.
 *
 * The `<img alt>` never leaves the page. The canvas over it is drawn once per size and per theme,
 * when it is first seen. Under 32px a picture stays plain; up to 48px it is dithered at one pixel.
 * A photo from another origin that forbids reading its pixels keeps the image, under a CSS screen.
 *
 *   ┌──────────────┐
 *   │ · • ● ● • ·  │  ink   = the theme's text colour (`text-*` on the picture)
 *   │ • ● ● ● ● •  │  paper = `--picture-paper`, a raised surface by default
 *   └──────────────┘
 */
import * as React from "react";

import type { PictureFit, PictureTone } from "@/registry/base/lib/picture-marks";
import type { RenderId } from "@/registry/core/lib/engine/render";
import { useRender } from "@/registry/core/lib/live-theme";
import { cn } from "@/registry/core/lib/utils";

export type { PictureFit, PictureTone };
export type PictureRadius = "none" | "sm" | "md" | "lg" | "card" | "inherit" | "full";

/** What an `<img>` under PictureMarks wears: it leaves once its drawing is there. */
export const PICTURE_IMAGE_CLASS =
  "transition-opacity duration-slow ease-standard data-[marks=painted]:opacity-0 data-[marks=pending]:grayscale data-[marks=screen]:grayscale motion-reduced:transition-none";

export interface PictureMarksProps extends Omit<React.ComponentProps<"canvas">, "children"> {
  /** The page's render by default. */
  render?: RenderId;
  /** `ink`: the theme's two inks. `color`: each mark keeps the photo's own colour. */
  tone?: PictureTone;
  fit?: PictureFit;
}

const sameOrigin = (src: string) => {
  try {
    const { protocol, origin } = new URL(src, location.href);
    return protocol === "data:" || protocol === "blob:" || origin === location.origin;
  } catch {
    return false;
  }
};

/** Another reader of the same photo, asked for with permission to read its pixels. */
function readable(img: HTMLImageElement): Promise<HTMLImageElement> {
  const src = img.currentSrc || img.src;
  if (img.crossOrigin !== null || sameOrigin(src)) return Promise.resolve(img);
  const copy = new Image();
  copy.crossOrigin = "anonymous";
  copy.src = src;
  return copy.decode().then(() => copy);
}

const idle = (run: () => void): (() => void) => {
  if (typeof requestIdleCallback === "undefined") {
    const id = setTimeout(run, 32);
    return () => clearTimeout(id);
  }
  const id = requestIdleCallback(run, { timeout: 400 });
  return () => cancelIdleCallback(id);
};

/** The drawing over the image that comes just before it. Renders nothing on a plain page. */
function PictureMarks({ render: explicit, ...props }: PictureMarksProps) {
  const render = useRender(explicit);
  if (render === "plain") return null;
  return <PictureCanvas render={render} forced={explicit !== undefined} {...props} />;
}

function PictureCanvas({
  render,
  forced,
  tone = "ink",
  fit = "cover",
  className,
  ...props
}: PictureMarksProps & { render: Exclude<RenderId, "plain">; forced: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    // `data-render="plain"` around it opts the picture out, unless it asked for a render by name.
    if (!canvas || !box || (!forced && box.closest("[data-render]")?.getAttribute("data-render") === "plain")) return;
    let gone = false;
    let undo: (() => void)[] = [];
    let current: HTMLImageElement | undefined;
    const clear = () => {
      for (const fn of undo) fn();
      undo = [];
      delete canvas.dataset.state;
      if (current) delete current.dataset.marks;
    };
    const mark = (img: HTMLImageElement, state: "painted" | "screen" | undefined) => {
      if (state) canvas.dataset.state = state;
      else delete canvas.dataset.state;
      if (state) img.dataset.marks = state;
      else delete img.dataset.marks;
    };

    const start = (img: HTMLImageElement) => {
      clear();
      current = img;
      img.dataset.marks = "pending";
      let stopped = false;
      undo.push(() => {
        stopped = true;
      });
      const alive = () => !gone && !stopped;
      const draw = async () => {
        try {
          const [{ keepPainted }, source] = await Promise.all([
            import("@/registry/base/lib/picture-marks"),
            readable(img),
          ]);
          if (!alive()) return;
          undo.push(
            idle(() => {
              if (!alive()) return;
              undo.push(
                keepPainted(canvas, img, source, {
                  render,
                  tone,
                  fit,
                  onPaint: (result) =>
                    mark(img, result === "painted" ? "painted" : result === "refused" ? "screen" : undefined),
                }),
              );
            }),
          );
        } catch {
          if (alive()) mark(img, "screen");
        }
      };
      const seen = () => {
        if (img.complete && img.naturalWidth > 0) void draw();
      };
      // Loaded again (another `src`, a denser `srcset`): drawn again.
      const onLoad = () => start(img);
      img.addEventListener("load", onLoad);
      undo.push(() => img.removeEventListener("load", onLoad));
      if (typeof IntersectionObserver === "undefined") return seen();
      const watcher = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          watcher.disconnect();
          seen();
        },
        { rootMargin: "160px" },
      );
      watcher.observe(img);
      undo.push(() => watcher.disconnect());
    };

    // An avatar's image joins the page only once it is loaded: wait for it, and follow its replacements.
    const find = () => {
      const img = canvas.previousElementSibling;
      const next = img instanceof HTMLImageElement ? img : undefined;
      if (next === current) return;
      if (next) start(next);
      else {
        clear();
        current = undefined;
      }
    };
    find();
    const siblings = new MutationObserver(find);
    siblings.observe(box, { childList: true });
    return () => {
      gone = true;
      siblings.disconnect();
      clear();
    };
  }, [render, forced, tone, fit]);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable.
    <canvas
      ref={ref}
      aria-hidden="true"
      data-slot="picture-marks"
      data-tone={tone}
      className={cn(
        "pointer-events-none absolute inset-0 size-full rounded-[inherit] text-foreground opacity-0 transition-opacity duration-slow ease-standard [--picture-paper:var(--surface-raised)] data-[state=painted]:opacity-100 motion-reduced:transition-none",
        // The photo may not be read: the page's own screen, laid over it in the paper colour.
        "data-[state=screen]:bg-(--picture-paper) data-[state=screen]:opacity-45 data-[state=screen]:[mask-image:var(--render-fill,linear-gradient(transparent,transparent))]",
        className,
      )}
      {...props}
    />
  );
}

const RADIUS: Record<PictureRadius, string> = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  card: "rounded-(--card-radius)",
  inherit: "rounded-[inherit]",
  full: "rounded-full",
};

export interface PictureProps extends Omit<React.ComponentProps<"img">, "ref"> {
  src: string;
  alt: string;
  ref?: React.Ref<HTMLSpanElement>;
  /** What it is drawn with. The page's render by default; `plain` is a plain image, always. */
  render?: RenderId;
  /** `ink`: the theme's two inks. `color`: each mark keeps the photo's own colour. Default `ink`. */
  tone?: PictureTone;
  /** Default `cover`. */
  fit?: PictureFit;
  /** Width over height: `16 / 9`, or any CSS `aspect-ratio`. The image's own by default. */
  ratio?: number | string;
  /** Default `card`. `inherit` follows the box it fills. */
  radius?: PictureRadius;
  /** The photo itself comes back under the pointer, or when the interactive card around it is hovered or focused. */
  reveal?: boolean;
  /** Classes of the `<img>`; `className` is the frame's. */
  imageClassName?: string;
}

function Picture({
  src,
  alt,
  ref,
  render,
  tone = "ink",
  fit = "cover",
  ratio,
  radius = "card",
  reveal = false,
  className,
  imageClassName,
  style,
  children,
  ...props
}: PictureProps) {
  return (
    <span
      ref={ref}
      data-slot="picture"
      data-tone={tone}
      data-reveal={reveal ? "" : undefined}
      className={cn(
        "group/picture relative isolate block w-full overflow-hidden",
        // A light photo on a light page still has an edge.
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-foreground/10 after:ring-inset",
        RADIUS[radius],
        className,
      )}
      style={ratio === undefined ? style : { aspectRatio: ratio, ...style }}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        data-slot="picture-image"
        {...props}
        className={cn(
          "block w-full",
          ratio === undefined ? "h-auto" : "h-full",
          fit === "cover" ? "object-cover" : "object-contain",
          PICTURE_IMAGE_CLASS,
          tone === "color" && "data-[marks]:grayscale-0",
          reveal &&
            "group-hover/picture:data-[marks]:opacity-100! in-[[data-interactive]:hover]:data-[marks]:opacity-100! in-[[data-interactive]:focus-visible]:data-[marks]:opacity-100!",
          imageClassName,
        )}
      />
      <PictureMarks
        render={render}
        tone={tone}
        fit={fit}
        className={cn(
          reveal &&
            "group-hover/picture:opacity-0! in-[[data-interactive]:hover]:opacity-0! in-[[data-interactive]:focus-visible]:opacity-0!",
        )}
      />
      {children}
    </span>
  );
}

export { Picture, PictureMarks };
