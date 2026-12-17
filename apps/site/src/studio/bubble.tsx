/**
 * The studio's control bubble: a cog you park in a corner or on a side of the
 * window. Open, it is a small panel with one tab per mode (look, style, colour,
 * material, motion, atmosphere, type, export) and that mode's controls; its
 * footer explains the control under the pointer. Drag it by its cog or its
 * header: the cog snaps to the nearest of six places, the open panel docks on
 * that side, and the place is remembered. Its ground is opaque whatever the
 * material, so the tool stays readable while the theme under it changes.
 */
import {
  type ComponentType,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  Activity,
  Box,
  CloudFog,
  Download,
  GripVertical,
  Layers,
  Minimize2,
  Palette,
  Settings,
  Sparkles,
  Type,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { type Dock, type DockRow, dock, type StudioMode, useDock, useFocus } from "./state";

export interface ModeDef {
  readonly id: StudioMode;
  readonly label: string;
  readonly icon: ComponentType<{ className?: string }>;
  /** What the mode decides, shown in the footer when no control is under the pointer. */
  readonly lead: string;
}

export const MODE_DEFS: readonly ModeDef[] = [
  {
    id: "look",
    label: "Look",
    icon: Sparkles,
    lead: "A whole theme at once: a ready-made look, or one drawn from a word.",
  },
  {
    id: "style",
    label: "Style",
    icon: Layers,
    lead: "The design language: grounds, lines, corners, depth and default type.",
  },
  { id: "color", label: "Colour", icon: Palette, lead: "Light or dark, the accent, and exact colours over the style." },
  {
    id: "material",
    label: "Material",
    icon: Box,
    lead: "What surfaces are made of, and how overlays appear out of their trigger.",
  },
  {
    id: "motion",
    label: "Motion",
    icon: Activity,
    lead: "How things arrive, open, press and hover, and how long it takes.",
  },
  {
    id: "atmosphere",
    label: "Atmos.",
    icon: CloudFog,
    lead: "What the interface is made of: a backdrop, textures, and where they go.",
  },
  { id: "type", label: "Type", icon: Type, lead: "The three faces and the icon set." },
  {
    id: "export",
    label: "Export",
    icon: Download,
    lead: "Take the theme into a project: CLI, CSS, JSON or a registry item.",
  },
];

const EDGE = 16;
const TOP = 64; // under the site bar
const DRAG_START = 5;

/** The pixel position of a box of `w`×`h` parked at `d` in the window. */
function place(d: Pick<Dock, "side" | "row">, w: number, h: number, vw: number, vh: number) {
  const x = d.side === "l" ? EDGE : vw - w - EDGE;
  const y = d.row === "t" ? TOP : d.row === "b" ? vh - h - EDGE : Math.max(TOP, (vh + TOP - EDGE - h) / 2);
  return { x, y };
}

function useWindowSize() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return size;
}

/** Drag by a handle; a press that does not travel is a click. Returns the live offset while dragging. */
function useDrag(onDrop: (x: number, y: number) => void, onClick?: () => void) {
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const s = start.current;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!s.moved && Math.hypot(dx, dy) < DRAG_START) return;
      s.moved = true;
      setOffset({ x: dx, y: dy });
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const s = start.current;
      start.current = null;
      setOffset(null);
      if (!s) return;
      if (s.moved) onDrop(e.clientX, e.clientY);
      else onClick?.();
    },
    onPointerCancel() {
      start.current = null;
      setOffset(null);
    },
  };
  return { offset, handlers };
}

const nearest = (x: number, y: number, vw: number, vh: number): Pick<Dock, "side" | "row"> => {
  const third = (vh - TOP) / 3;
  const row: DockRow = y < TOP + third ? "t" : y < TOP + third * 2 ? "m" : "b";
  return { side: x < vw / 2 ? "l" : "r", row };
};

export function StudioBubble({
  mode,
  onMode,
  tools,
  children,
}: {
  mode: StudioMode;
  onMode: (mode: StudioMode) => void;
  /** Buttons at the right of the header (undo, redo). */
  tools?: ReactNode;
  /** The active mode's controls. */
  children: ReactNode;
}) {
  const d = useDock();
  const vp = useWindowSize();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 48, h: 48 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const drop = (x: number, y: number) => dock.set((cur) => ({ ...cur, ...nearest(x, y, vp.w, vp.h) }));
  const cog = useDrag(drop, () => dock.set((cur) => ({ ...cur, open: true })));
  const grip = useDrag(drop);
  const offset = cog.offset ?? grip.offset;
  // Folded, the cog floats at one of six places; open, the panel docks on that side, full height.
  const at = d.open ? { x: place(d, size.w, size.h, vp.w, vp.h).x, y: TOP } : place(d, size.w, size.h, vp.w, vp.h);
  const active = MODE_DEFS.find((m) => m.id === mode) ?? (MODE_DEFS[0] as ModeDef);
  const f = useFocus();
  const scroller = useRef<HTMLDivElement>(null);
  // A new mode starts at the top of its controls.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [mode]);

  return (
    <div
      ref={box}
      data-studio-bubble
      style={{
        left: at.x + (offset?.x ?? 0),
        top: at.y + (offset?.y ?? 0),
        transition: offset ? "none" : "left 260ms cubic-bezier(0.2,0.9,0.3,1), top 260ms cubic-bezier(0.2,0.9,0.3,1)",
      }}
      className={cn(
        "fixed z-40",
        d.open && "max-sm:top-auto! max-sm:right-2! max-sm:bottom-2! max-sm:left-2! sm:w-[22.5rem]",
      )}
    >
      {d.open ? (
        <section
          aria-label="Theme controls"
          className="flex h-[calc(100svh-5rem)] flex-col overflow-hidden rounded-(--overlay-radius) border border-line-strong bg-popover text-popover-foreground shadow-(--overlay-shadow) max-sm:h-auto max-sm:max-h-[58svh]"
        >
          <header className="flex items-center gap-1 border-b border-line py-1.5 pr-1.5 pl-1">
            <button
              type="button"
              aria-label="Move the controls (drag to a corner or a side)"
              title="Drag to a corner or a side"
              {...grip.handlers}
              className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing max-sm:hidden"
            >
              <GripVertical className="size-4" />
            </button>
            <active.icon className="size-4 shrink-0 text-primary max-sm:ml-2" />
            <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
              {active.label === "Atmos." ? "Atmosphere" : active.label}
            </h2>
            {tools}
            <button
              type="button"
              aria-label="Fold the controls into the cog"
              title="Fold into the cog"
              onClick={() => dock.set((cur) => ({ ...cur, open: false }))}
              className="flex size-8 shrink-0 items-center justify-center rounded-(--button-radius) text-muted-foreground hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Minimize2 className="size-4" />
            </button>
          </header>

          <nav aria-label="Modes" className="grid grid-cols-8 border-b border-line">
            {MODE_DEFS.map((m) => {
              const on = m.id === mode;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => onMode(m.id)}
                  className={cn(
                    "relative flex min-w-0 flex-col items-center gap-1 px-0.5 pt-2 pb-1.5 text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    on &&
                      "text-foreground after:absolute after:inset-x-1.5 after:bottom-0 after:h-0.5 after:bg-primary",
                  )}
                >
                  <m.icon className={cn("size-4", on && "text-primary")} />
                  <span className="max-w-full truncate text-[10px] leading-none">{m.label}</span>
                </button>
              );
            })}
          </nav>

          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>

          <footer
            aria-live="polite"
            className="h-[4.4rem] shrink-0 overflow-hidden border-t border-line bg-surface-sunken/70 px-3.5 py-2 text-[11.5px] leading-snug text-muted-foreground max-sm:h-auto"
          >
            {f.key && f.label ? (
              <p className="line-clamp-3">
                <span className="font-medium text-foreground">{f.label}</span>
                {f.hint ? `: ${f.hint}` : null}
              </p>
            ) : (
              active.lead
            )}
          </footer>
        </section>
      ) : (
        <button
          type="button"
          aria-label="Open the theme controls (drag to move)"
          title="Theme controls: click to open, drag to move"
          {...cog.handlers}
          className="flex size-12 cursor-grab touch-none items-center justify-center rounded-full border border-line-strong bg-popover text-foreground shadow-(--overlay-shadow) transition-transform duration-fast hover:scale-105 focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
        >
          <Settings className="size-5" />
        </button>
      )}
    </div>
  );
}
