/**
 * The bench: the item in a page of its own (`/preview/:name`), at any width and
 * zoom, alone or beside itself in another theme. Both sides keep the same size
 * and scroll together. Moving the edge writes one CSS variable; React hears of
 * the width on release.
 */
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/registry/core/lib/utils";
import type { PrimitivesId } from "../catalog";
import type { PreviewSyncPayload } from "../pages/preview";
import { type Look, type Scene, WIDTH } from "./scene";

/** The place of an element in its document, to find the same one in the other pane. */
function pathOf(el: Element): number[] {
  const path: number[] = [];
  for (let e: Element | null = el; e?.parentElement; e = e.parentElement)
    path.unshift([...e.parentElement.children].indexOf(e));
  return path;
}
const at = (doc: Document, path: readonly number[]) =>
  path.reduce<Element | undefined>((e, i) => e?.children[i], doc.documentElement);

/** What scrolls in the pane being used scrolls in the other one. */
function link(doc: Document, others: () => readonly Document[], lead: { current: Document | null }) {
  const take = () => {
    lead.current = doc;
  };
  for (const type of ["pointerover", "wheel", "touchstart", "keydown"])
    doc.addEventListener(type, take, { capture: true, passive: true });
  let raf = 0;
  doc.addEventListener(
    "scroll",
    (e) => {
      if (lead.current !== doc || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const from = e.target instanceof doc.defaultView!.Element ? e.target : doc.scrollingElement;
        if (!from) return;
        const path = from === doc.scrollingElement ? null : pathOf(from);
        for (const twin of others()) {
          const to = path ? at(twin, path) : twin.scrollingElement;
          if (!to) continue;
          const share = (pos: number, size: number, room: number) => (size > room ? pos / (size - room) : 0);
          to.scrollTop =
            share(from.scrollTop, from.scrollHeight, from.clientHeight) * (to.scrollHeight - to.clientHeight);
          to.scrollLeft =
            share(from.scrollLeft, from.scrollWidth, from.clientWidth) * (to.scrollWidth - to.clientWidth);
        }
      });
    },
    { capture: true, passive: true },
  );
}

type Frames = Map<string, HTMLIFrameElement>;

function Screen({
  item,
  look,
  payload,
  rtl,
  frames,
  lead,
}: {
  item: string;
  look: Look;
  payload: Omit<PreviewSyncPayload, "theme">;
  rtl: boolean;
  frames: Frames;
  lead: { current: Document | null };
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  // The first item stays in `src`: the next ones move the page inside, without loading it again.
  const [first] = useState(item);
  const [ready, setReady] = useState(false);
  const live = useRef({ look, payload, rtl });
  live.current = { look, payload, rtl };

  const push = useCallback(() => {
    const win = ref.current?.contentWindow;
    if (!win) return;
    const { look, payload, rtl } = live.current;
    win.document.documentElement.dir = rtl ? "rtl" : "ltr";
    win.postMessage(
      { type: "bibz-preview-state", payload: { ...payload, theme: look.theme } satisfies PreviewSyncPayload },
      window.location.origin,
    );
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    frames.set(look.key, el);
    let linked: Document | null = null;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== el.contentWindow) return;
      if ((e.data as { type?: string } | null)?.type !== "bibz-preview-ready") return;
      push();
      setReady(true);
      const doc = el.contentDocument;
      if (doc && doc !== linked) {
        linked = doc;
        link(
          doc,
          () =>
            [...frames.values()].filter((f) => f !== el).flatMap((f) => (f.contentDocument ? [f.contentDocument] : [])),
          lead,
        );
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      frames.delete(look.key);
    };
  }, [frames, lead, look.key, push]);

  useEffect(push, [push, look, payload, rtl]);

  useEffect(() => {
    const win = ref.current?.contentWindow;
    const path = `/preview/${encodeURIComponent(item)}`;
    // Before its first page, the frame is still blank: `src` brings it there.
    if (!win?.location.pathname.startsWith("/preview/") || win.location.pathname === path) return;
    win.history.replaceState(null, "", path);
    win.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    win.scrollTo(0, 0);
  }, [item, ready]);

  return (
    <iframe
      ref={ref}
      src={`/preview/${encodeURIComponent(first)}`}
      title={`${item}, ${look.label}`}
      data-lab-screen={look.key}
      onLoad={push}
      className={cn(
        "absolute top-0 left-0 block origin-top-left border-0 bg-surface-page transition-opacity duration-base group-data-dragging/bench:pointer-events-none",
        !ready && "opacity-0",
      )}
      style={{ width: "var(--lab-w)", height: "calc(100% / var(--lab-z))", transform: "scale(var(--lab-z))" }}
    />
  );
}

/** Room kept on each side of a screen narrower than the canvas, for its handle. */
const GUTTER = 24;

export function Bench({
  scene,
  looks,
  lib,
  onWidth,
  onLive,
}: {
  scene: Scene;
  looks: readonly Look[];
  lib: PrimitivesId;
  onWidth: (w: number) => void;
  /** The size as it moves: the readout of the toolbar, written without a render. */
  onLive: (w: number, zoom: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [frames] = useState<Frames>(() => new Map());
  const lead = useRef<Document | null>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const stacked = room.w > 0 && room.w < 720 && looks.length > 1;
  const paneW = stacked || looks.length === 1 ? room.w : Math.floor((room.w - 1) / 2);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const inside = scene.w > 0 ? paneW - 2 * GUTTER : paneW;
  const zoom = scene.zoom || (scene.w > 0 && paneW > 0 ? Math.min(1, inside / scene.w) : 1);
  const width = scene.w || Math.round(paneW / zoom);
  useLayoutEffect(() => {
    if (paneW > 0) onLive(width, zoom);
  }, [width, zoom, paneW, onLive]);

  const payload = useMemo(() => ({ backdrop: scene.backdrop, primitives: lib }), [scene.backdrop, lib]);

  const drag = useRef<{ x: number; w: number; next: number; raf: number } | null>(null);
  const clampW = (w: number) => Math.round(Math.min(WIDTH.max, Math.max(WIDTH.min, w)));
  const handle = {
    role: "slider",
    tabIndex: 0,
    "aria-label": "Width of the screen",
    "aria-orientation": "horizontal",
    "aria-valuemin": WIDTH.min,
    "aria-valuemax": WIDTH.max,
    "aria-valuenow": width,
    "aria-valuetext": `${width} pixels`,
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.focus();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, w: width, next: width, raf: 0 };
      box.current?.setAttribute("data-dragging", "");
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d) return;
      // The screen is centred: its edge moves by half of what it grows.
      d.next = Math.min(clampW(d.w + (2 * (e.clientX - d.x)) / zoom), Math.max(WIDTH.min, Math.round(paneW / zoom)));
      d.raf ||= requestAnimationFrame(() => {
        d.raf = 0;
        box.current?.style.setProperty("--lab-w", `${d.next}px`);
        onLive(d.next, zoom);
      });
    },
    onPointerUp() {
      const d = drag.current;
      drag.current = null;
      box.current?.removeAttribute("data-dragging");
      if (!d) return;
      cancelAnimationFrame(d.raf);
      // Pulled to the edge of the canvas, it fills it again.
      const full = d.next >= Math.round(paneW / zoom) - 8;
      const next = full ? 0 : d.next;
      box.current?.style.setProperty("--lab-w", `${full ? Math.round(paneW / zoom) : d.next}px`);
      onWidth(next);
    },
    onPointerCancel() {
      drag.current = null;
      box.current?.removeAttribute("data-dragging");
      box.current?.style.setProperty("--lab-w", `${width}px`);
    },
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      const step = e.shiftKey ? 64 : 8;
      const to = { ArrowLeft: width - step, ArrowRight: width + step, Home: WIDTH.min, End: 0 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      onWidth(to === 0 ? 0 : clampW(to));
    },
  } as const;

  return (
    <div
      ref={box}
      data-lab-bench
      style={{ "--lab-w": `${width}px`, "--lab-z": zoom } as React.CSSProperties}
      className={cn(
        "group/bench grid min-h-0 flex-1 bg-surface-sunken data-dragging:cursor-ew-resize",
        looks.length > 1 && (stacked ? "grid-rows-2 divide-y divide-line" : "grid-cols-2 divide-x divide-line"),
      )}
    >
      {paneW > 0 &&
        looks.map((look) => (
          <div key={look.key} className="flex min-h-0 min-w-0 flex-col overflow-hidden">
            {looks.length > 1 && (
              <p className="flex h-7 shrink-0 items-center justify-center border-b border-line bg-background text-xs text-muted-foreground">
                {look.label}
              </p>
            )}
            <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
              <div className="relative mx-auto h-full" style={{ width: "calc(var(--lab-w) * var(--lab-z))" }}>
                <Screen item={scene.item} look={look} payload={payload} rtl={scene.rtl} frames={frames} lead={lead} />
                <div
                  {...handle}
                  data-lab-handle={look.key}
                  className={cn(
                    "group/handle absolute inset-y-0 z-10 flex w-6 cursor-ew-resize touch-none items-center justify-center outline-none",
                    scene.w > 0 ? "-right-6" : "right-0",
                  )}
                >
                  <span className="h-10 w-1 rounded-full bg-line-strong transition-[background-color,scale] duration-fast group-hover/handle:scale-y-125 group-hover/handle:bg-foreground group-focus-visible/handle:bg-ring group-focus-visible/handle:outline-2 group-focus-visible/handle:outline-offset-2 group-focus-visible/handle:outline-ring" />
                </div>
              </div>
            </div>
          </div>
        ))}
    </div>
  );
}
