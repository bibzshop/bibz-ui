/**
 * An item in a grid: its demo, live and as large as the frame lets it be, its name, one line.
 * The demo is out of reach of the pointer and the keyboard; the tile is one link.
 */
import { type ReactNode, startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/registry/core/lib/utils";
import { type DemoModule, type Entry, loadDemo } from "./catalog";
import { DemoBoundary } from "./demo";
import { enqueueMount, useNear } from "./hooks";
import { SiteLink } from "./link";

const modules = new Map<string, DemoModule>();
const PAD = 16;
const SCREEN = 960;

/**
 * A demo at the scale that shows it whole: never above its real size, never under `least`; what
 * is still taller than the frame shows its top.
 */
export function Miniature({
  item,
  className,
  stage,
  least = 0.5,
}: {
  item: Entry;
  className?: string;
  /** The width a screen is laid out in, in px: 960 for a full-screen demo; set, a padded one fills the frame too. */
  stage?: number;
  least?: number;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const near = useNear(frame);
  const [mod, setMod] = useState<DemoModule | null>(null);
  const [fit, setFit] = useState<{ scale: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!near || !item.hasDemo) {
      setMod(null);
      setFit(null);
      return;
    }
    let live = true;
    const show = (m: DemoModule) => live && startTransition(() => setMod(m));
    const cancel = enqueueMount(() => {
      const known = modules.get(item.name);
      if (known) {
        show(known);
        return;
      }
      loadDemo(item)?.then(
        (m) => {
          modules.set(item.name, m);
          show(m);
        },
        (error: unknown) => console.error(error),
      );
    });
    return () => {
      live = false;
      cancel();
    };
  }, [near, item]);

  const full = mod?.layout === "fullscreen";
  const wide = stage !== undefined && mod?.layout === "padded";
  useLayoutEffect(() => {
    const box = frame.current;
    const el = content.current;
    if (!mod || !box || !el) return;
    const measure = () => {
      const cw = box.clientWidth;
      const ch = box.clientHeight;
      if (full) {
        const scale = cw / Math.max(stage ?? SCREEN, cw);
        el.style.height = `${ch / scale}px`;
        setFit((f) => (f?.scale === scale ? f : { scale, x: 0, y: 0 }));
        return;
      }
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h) return;
      const across = (cw - 2 * PAD) / w;
      const scale = wide ? Math.min(1, across) : Math.max(least, Math.min(1, across, (ch - 2 * PAD) / h));
      const next = {
        scale,
        x: Math.max(PAD, (cw - w * scale) / 2),
        y: Math.max(PAD, (ch - h * scale) / 2),
      };
      setFit((f) =>
        f && Math.abs(f.scale - next.scale) < 0.01 && Math.abs(f.x - next.x) < 2 && Math.abs(f.y - next.y) < 2
          ? f
          : next,
      );
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(box);
    if (!full) sizes.observe(el);
    return () => sizes.disconnect();
  }, [mod, full, wide, stage, least]);

  const Demo = mod?.default;
  return (
    <div ref={frame} aria-hidden className={cn("relative overflow-hidden bg-surface-page surface-page", className)}>
      {Demo && (
        <div
          ref={content}
          inert
          className={cn(
            "pointer-events-none absolute top-0 left-0 origin-top-left opacity-0 transition-opacity duration-base select-none motion-reduced:transition-none",
            fit && "opacity-100",
            mod.layout === "padded" && !wide && "w-[40rem]",
            mod.layout !== "padded" && !full && "flex w-max max-w-[36rem] min-w-[20rem] justify-center",
          )}
          style={{
            ...(full && { width: `max(100%, ${stage ?? SCREEN}px)` }),
            ...(wide && { width: stage }),
            ...(fit && { transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` }),
          }}
        >
          <DemoBoundary fallback={<span className="font-mono text-xs text-muted-foreground">{item.name}</span>}>
            <Demo />
          </DemoBoundary>
        </div>
      )}
    </div>
  );
}

export function Tile({
  item,
  className,
  preview = "h-52",
  stage,
  action,
}: {
  item: Entry;
  className?: string;
  /** Size of the preview. */
  preview?: string;
  stage?: number;
  /** Beside the name, above the tile's own link. */
  action?: ReactNode;
}) {
  return (
    // The link is the name, stretched over the tile: a demo may hold links of its own.
    <article className={cn("site-tile group/tile relative flex flex-col", className)}>
      <Miniature
        item={item}
        {...(stage && { stage })}
        className={cn(
          "rounded-(--card-radius) border border-line transition-colors duration-fast group-focus-within/tile:border-ring group-hover/tile:border-line-strong",
          preview,
        )}
      />
      <div className="mt-2.5 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h3 className="text-sm font-medium">
            <SiteLink
              to={`/components/${item.name}`}
              className="underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-(--card-radius) focus-visible:underline"
            >
              {item.title ?? item.name}
            </SiteLink>
          </h3>
          <p className="line-clamp-1 text-sm text-muted-foreground">{item.description}</p>
        </div>
        {action && <div className="relative z-10 shrink-0">{action}</div>}
      </div>
    </article>
  );
}

export const TILES = "grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3";
