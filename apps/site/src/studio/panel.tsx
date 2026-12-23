/**
 * The studio's panel: six short tabs in the order one decides (a look, the style, how it behaves, what it
 * is drawn with, colour, type), the alert when a text cannot be read,
 * and under them all, whatever tab is open, the locks and the shuffle. Beside
 * the stage on a wide screen; on a phone, a sheet under it that you drag
 * between three heights, the preview always in sight.
 */
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Kbd } from "@/registry/base/ui/kbd";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Dices, Lock, LockOpen } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import type { Issue, Readings } from "./contrast";
import { ColourPanel, ContrastAlert } from "./panels/colour";
import { LookPanel } from "./panels/look";
import { MotionPanel } from "./panels/motion";
import { ShapePanel } from "./panels/shape";
import { SurfacePanel } from "./panels/surface";
import { TypePanel } from "./panels/type";
import { locks, toggleLock, useStudioContext } from "./state";
import { PARTS, randomWord, themeFromWord } from "./theme-ops";

export const TABS = [{ id: "look", name: "Looks" }, ...PARTS] as const;
export type TabId = (typeof TABS)[number]["id"];

function ShuffleBar() {
  const { wear } = useStudioContext();
  const kept = locks.use();
  return (
    <div className="space-y-2.5 border-t border-line p-3">
      <div role="group" aria-label="Keep while shuffling" className="flex justify-between gap-0.5">
        {PARTS.map((p) => {
          const on = kept.includes(p.id);
          const Icon = on ? Lock : LockOpen;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              title={on ? `${p.name} stays` : `Keep ${p.name.toLowerCase()} while shuffling`}
              onClick={() => toggleLock(p.id)}
              className={cn(
                "flex h-7 shrink-0 items-center gap-0.5 rounded-(--button-radius) px-1 text-xs pointer-coarse:h-10 text-muted-foreground outline-none transition-colors duration-fast hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                on && "bg-foreground text-background hover:bg-foreground hover:text-background",
              )}
            >
              <Icon className="size-3 shrink-0" />
              {p.name}
            </button>
          );
        })}
      </div>
      <Button type="button" className="w-full pointer-coarse:h-10" onClick={() => wear(themeFromWord(randomWord()))}>
        <Dices /> Shuffle
        <Kbd className="ml-1 bg-primary-foreground/15 text-primary-foreground max-lg:hidden">R</Kbd>
      </Button>
    </div>
  );
}

type Snap = "low" | "half" | "tall";
/** Share of the page under the site bar the sheet takes at each stop. */
const SNAPS: Record<Snap, number> = { low: 0.24, half: 0.52, tall: 0.74 };
const ORDER: readonly Snap[] = ["low", "half", "tall"];

/** The sheet's height while it is dragged, and where it lands: the nearest stop, or the next one on a flick. */
function useSheet(snap: Snap, onSnap: (snap: Snap) => void) {
  const box = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; h: number; at: number; v: number; moved: boolean } | null>(null);
  const room = () => window.innerHeight - 48;
  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      const h = box.current?.offsetHeight ?? 0;
      drag.current = { y: e.clientY, h, at: performance.now(), v: 0, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d || !box.current) return;
      const dy = d.y - e.clientY;
      if (Math.abs(dy) > 4) d.moved = true;
      const now = performance.now();
      d.v = dy / Math.max(1, now - d.at);
      box.current.style.transition = "none";
      box.current.style.height = `${Math.min(room() * 0.8, Math.max(120, d.h + dy))}px`;
    },
    onPointerUp() {
      const d = drag.current;
      drag.current = null;
      if (!d || !box.current) return;
      box.current.style.transition = "";
      const share = box.current.offsetHeight / room();
      box.current.style.height = "";
      if (!d.moved) {
        onSnap(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length] ?? "half");
        return;
      }
      const near = [...ORDER].sort((a, b) => Math.abs(SNAPS[a] - share) - Math.abs(SNAPS[b] - share))[0] ?? "half";
      const flick = Math.abs(d.v) > 0.6 && near === snap;
      const next = ORDER[Math.min(2, Math.max(0, ORDER.indexOf(near) + (flick ? Math.sign(d.v) : 0)))];
      onSnap(next ?? near);
    },
    onPointerCancel() {
      drag.current = null;
      if (box.current) box.current.style.cssText = "";
    },
  };
  return { box, handlers };
}

export function StudioPanel({
  tab,
  onTab,
  readings,
  issues,
}: {
  tab: TabId;
  onTab: (tab: TabId) => void;
  readings: Readings | null;
  issues: readonly Issue[];
}) {
  const kept = locks.use();
  const [snap, setSnap] = useState<Snap>("half");
  const sheet = useSheet(snap, setSnap);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A new tab starts at its top.
    if (tab && scroller.current) scroller.current.scrollTop = 0;
  }, [tab]);

  return (
    <aside
      ref={sheet.box}
      aria-label="Theme"
      data-studio-panel
      style={{ "--sheet": `${SNAPS[snap] * 100}%` } as React.CSSProperties}
      className="flex min-h-0 w-[22rem] shrink-0 flex-col border-l border-line bg-background max-lg:h-(--sheet) max-lg:w-full max-lg:rounded-t-[min(var(--overlay-radius),1.25rem)] max-lg:border-t max-lg:border-l-0 max-lg:transition-[height] max-lg:duration-base max-lg:ease-enter motion-reduced:transition-none"
    >
      <button
        type="button"
        aria-label={`Resize the controls, now ${snap}`}
        {...sheet.handlers}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          setSnap(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length] ?? "half");
        }}
        className="flex h-6 shrink-0 pointer-coarse:h-8 cursor-grab touch-none items-center justify-center outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring lg:hidden"
      >
        <span className="h-1 w-9 rounded-full bg-line-strong" />
      </button>
      <Tabs value={tab} onValueChange={(v) => onTab(v as TabId)} className="min-h-0 flex-1 gap-0">
        <TabsList variant="underline" className="h-11! w-full shrink-0 justify-between gap-0 px-1.5">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id} className="relative min-w-0 flex-auto px-1! text-[13px]">
              {t.name}
              {t.id === "colour" && issues.length > 0 ? (
                <span className="absolute top-1 right-0 size-1.5 rounded-full bg-warning">
                  <span className="sr-only">, hard to read</span>
                </span>
              ) : (
                t.id !== "look" &&
                kept.includes(t.id) && <Lock aria-hidden className="absolute top-1 -right-0.5 size-2.5" />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent
          ref={scroller}
          value={tab}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <h2 className="sr-only">{TABS.find((t) => t.id === tab)?.name}</h2>
          <div key={tab} className="space-y-6 p-4">
            {tab === "look" && <LookPanel />}
            {tab === "shape" && <ShapePanel />}
            {tab === "motion" && <MotionPanel />}
            {tab === "surface" && <SurfacePanel />}
            {tab === "colour" && <ColourPanel readings={readings} issues={issues} />}
            {tab === "type" && <TypePanel />}
          </div>
        </TabsContent>
      </Tabs>
      {readings && <ContrastAlert readings={readings} issues={issues} />}
      <ShuffleBar />
    </aside>
  );
}
