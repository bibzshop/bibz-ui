/**
 * One screen, cut in slices, each slice in another style. The copies lie exactly on top of one another
 * and share one state, so a line of text goes on across a cut and a row ticked in one is ticked in all:
 * a style changes the drawing of a part, never its height nor its place. Drag a seam to compare.
 *
 * One copy is alive at a time, the one under the pointer; the others are inert, so that the keyboard
 * and a screen reader only ever meet one screen. A seam moves two custom properties and renders nothing.
 */
import { animate } from "animejs";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type MouseEvent as ReactMouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { GripVertical } from "@/registry/core/lib/icons";
import { resolveThemeRender, type Theme, useTheme } from "@/registry/core/lib/theme";
import type { SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { useInView, useMedia, useReducedMotion } from "../hooks";
import { Print } from "../signal/print";
import { lookOf } from "../signal/style-glyph";
import { useStyleSwitch } from "../signal/style-switch";
import { skinName } from "../studio/axis-ops";
import { ThemeFrame } from "../studio/live";
import { Screen, useRoastery } from "./screen";

/** The slices beside the site's own style: the first two it is not. Far apart on purpose. */
const BESIDE: readonly SkinId[] = ["clay", "nothing", "brutalist"];
/** Where the seams rest, as a share of the width. */
const REST = { wide: [0.45, 0.74], phone: [0.54] } as const;
const GAP = 0.06;

const marksOf = (theme: Theme) => (theme.texture > 0 ? resolveThemeRender(theme) : "plain");

function Seam({
  label,
  index,
  move,
  read,
  bounds,
}: {
  label: string;
  index: number;
  move: (index: number, to: number) => void;
  read: (index: number) => number;
  bounds: () => DOMRect | undefined;
}) {
  const el = useRef<HTMLDivElement>(null);
  const to = (at: number) => {
    move(index, at);
    el.current?.setAttribute("aria-valuenow", String(Math.round(read(index) * 100)));
  };
  return (
    <div
      ref={el}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(read(index) * 100)}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.dragging = "";
      }}
      onPointerMove={(e) => {
        const box = bounds();
        if (!box || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        to((e.clientX - box.left) / box.width);
      }}
      onLostPointerCapture={(e) => delete e.currentTarget.dataset.dragging}
      onKeyDown={(e: KeyboardEvent) => {
        const by = { ArrowLeft: -0.02, ArrowRight: 0.02, PageDown: -0.1, PageUp: 0.1, Home: -1, End: 1 }[e.key];
        if (by === undefined) return;
        e.preventDefault();
        to(read(index) + by);
      }}
      style={{ left: `var(--seam-${index})` }}
      className="group/seam absolute inset-y-0 z-20 -ml-4 flex w-8 cursor-ew-resize touch-none items-center justify-center outline-none select-none"
    >
      <span aria-hidden className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground" />
      <span
        aria-hidden
        className="relative grid h-9 w-5 place-items-center rounded-(--button-radius) bg-foreground text-background transition-[scale] duration-(--nerve-release) ease-(--nerve-ease-release) group-hover/seam:scale-110 group-focus-visible/seam:outline-2 group-focus-visible/seam:outline-offset-2 group-focus-visible/seam:outline-ring group-data-dragging/seam:scale-95 motion-reduced:transition-none"
      >
        <GripVertical className="size-3.5" />
      </span>
    </div>
  );
}

export function Seams({ className }: { className?: string }) {
  const { theme } = useTheme();
  const { pick } = useStyleSwitch();
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const wide = useMedia("(min-width: 48rem)");
  const still = useReducedMotion();
  const dark = theme.mode === "dark" || (theme.mode === "system" && systemDark);
  const s = useRoastery();

  const rest: readonly number[] = wide ? REST.wide : REST.phone;
  const slices = useMemo(
    () =>
      BESIDE.filter((id) => id !== theme.skin)
        .slice(0, rest.length)
        // The last one is in the other mode: day and night on one line of the table.
        .map((id, i) => lookOf(id, (i === 1) !== dark ? "dark" : "light")),
    [theme.skin, dark, rest.length],
  );

  /* ── the cuts ── */
  const box = useRef<HTMLDivElement>(null);
  const cuts = useRef<number[]>([1, 1]);
  const draw = useCallback(() => {
    for (const [i, at] of cuts.current.entries())
      box.current?.style.setProperty(`--seam-${i}`, `${(at * 100).toFixed(2)}%`);
  }, []);
  const move = useCallback(
    (i: number, to: number) => {
      const before = i > 0 ? (cuts.current[i - 1] ?? 0) + GAP : GAP;
      const after = i + 1 < rest.length ? (cuts.current[i + 1] ?? 1) - GAP : 1 - GAP;
      cuts.current[i] = Math.min(after, Math.max(before, to));
      draw();
    },
    [draw, rest.length],
  );
  const read = useCallback((i: number) => cuts.current[i] ?? 1, []);
  const bounds = useCallback(() => box.current?.getBoundingClientRect(), []);

  // The slices come in from the right, once the screen is there to be cut.
  const seen = useInView(box, "-25% 0px", true);
  useEffect(() => {
    if (!seen) return;
    if (still) {
      cuts.current = [...rest];
      draw();
      return;
    }
    const at = { a: cuts.current[0] ?? 1, b: cuts.current[1] ?? 1 };
    const run = animate(at, {
      a: rest[0] ?? 1,
      b: rest[1] ?? 1,
      duration: 1100,
      delay: 500,
      ease: "out(4)",
      onUpdate: () => {
        cuts.current = [at.a, at.b];
        draw();
      },
    });
    return () => {
      run.cancel();
    };
  }, [seen, still, rest, draw]);

  /* ── the living copy ── */
  const [alive, setAlive] = useState(0);
  const now = useRef(0);
  const at = (x: number) => {
    const r = bounds();
    const share = r ? (x - r.left) / r.width : 0;
    return cuts.current.slice(0, slices.length).filter((cut) => share > cut).length;
  };
  const wake = (i: number) => {
    if (now.current === i) return false;
    now.current = i;
    setAlive(i);
    return true;
  };
  // A finger gives no warning: the tap that wakes a copy is handed to it.
  const woken = useRef(false);
  const handOn = (e: ReactMouseEvent) => {
    if (!woken.current) return;
    woken.current = false;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("button, input");
    if (!under || !box.current?.contains(under)) return;
    under.focus({ preventScroll: true });
    under.click();
  };

  const names = [theme.skin, ...slices.map((l) => l.skin)];
  const frame = "mx-auto max-w-[92rem]";
  return (
    <div
      ref={box}
      data-seams
      onPointerMove={(e) => e.pointerType === "mouse" && wake(at(e.clientX))}
      onPointerDownCapture={(e) => {
        if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("[role=slider], [data-wear]")) return;
        flushSync(() => {
          woken.current = wake(at(e.clientX));
        });
      }}
      onClick={handOn}
      onPointerLeave={() => {
        // Somebody typing in a copy keeps it.
        if (!box.current?.querySelector(`[data-layer="${now.current}"]:focus-within`)) wake(0);
      }}
      className="relative isolate"
      style={{ "--seam-0": "100%", "--seam-1": "100%" } as CSSProperties}
    >
      <div data-layer="0" inert={alive !== 0} className={className}>
        <Print printKey={theme.skin} className={frame}>
          {/* The field runs behind the page: a clear card is not read through it. */}
          <div className="rounded-(--card-radius) bg-background">
            <Screen s={s} marks={marksOf(theme)} />
          </div>
        </Print>
      </div>
      {slices.map((look, i) => (
        <ThemeFrame
          key={i}
          theme={look}
          data-layer={i + 1}
          inert={alive !== i + 1}
          aria-hidden={alive !== i + 1}
          style={{
            clipPath: `inset(0 ${i + 1 < slices.length ? `calc(100% - var(--seam-${i + 1}))` : "0"} 0 var(--seam-${i}))`,
          }}
          className={cn("absolute inset-0 z-10", className)}
        >
          <div className={frame}>
            <Screen s={s} marks={marksOf(look)} />
          </div>
        </ThemeFrame>
      ))}
      {slices.map((look, i) => (
        <Seam
          key={i}
          index={i}
          label={`Seam between ${skinName(names[i] ?? "")} and ${skinName(look.skin)}`}
          move={move}
          read={read}
          bounds={bounds}
        />
      ))}
      {slices.map((look, i) => (
        <button
          key={i}
          type="button"
          data-wear={look.skin}
          onClick={() => pick(look.skin)}
          style={{
            left: `var(--seam-${i})`,
            maxWidth: `calc(${i + 1 < slices.length ? `var(--seam-${i + 1})` : "100%"} - var(--seam-${i}))`,
          }}
          className="absolute bottom-0 z-20 cursor-pointer truncate bg-foreground px-3 py-1.5 text-left font-mono text-xs text-background outline-none hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-background"
        >
          Wear {skinName(look.skin)}
        </button>
      ))}
    </div>
  );
}
