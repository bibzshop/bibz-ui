/**
 * The hero: the specimen sheet. Real demos from the registry laid out as
 * plates on one large board, in perspective (CSS 3D on real DOM, so every
 * plate stays clickable). Picking a style sends a wave across the board from
 * the plate nearest the click: each plate flips, wears the new style on its
 * own subtree halfway through (`applyTheme` scoped to the plate), and lands.
 * When the wave is done the theme itself changes, so the whole site follows.
 */
import { animate } from "animejs";
import { Component, type ComponentType, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Scan, Square } from "@/registry/core/lib/icons";
import { applyTheme, type Theme, useTheme } from "@/registry/core/lib/theme";
import { PALETTES, SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { ENTRIES, installCommand, isComponent, loadDemo } from "../../catalog";
import { enqueueMount, useInView, useMedia, useReducedMotion } from "./hooks";
import { kindOf, SPECIMENS, type Specimen } from "./specimens";

const COL = 304;
const ROW = 208;
const GAP = 24;
const RULER = 40;

const TOTAL = ENTRIES.filter(isComponent).length;

const span = (n: number, unit: number) => n * unit + (n - 1) * GAP;

// ── a plate ─────────────────────────────────────────────────────────────────

class Contain extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <span className="text-xs text-muted-foreground">Preview unavailable</span>
    ) : (
      this.props.children
    );
  }
}

function Crops() {
  const mark = "pointer-events-none absolute size-2.5 border-line-strong";
  return (
    <>
      <span aria-hidden className={cn(mark, "-top-1.5 -left-1.5 border-t border-l")} />
      <span aria-hidden className={cn(mark, "-top-1.5 -right-1.5 border-t border-r")} />
      <span aria-hidden className={cn(mark, "-bottom-1.5 -left-1.5 border-b border-l")} />
      <span aria-hidden className={cn(mark, "-right-1.5 -bottom-1.5 border-r border-b")} />
    </>
  );
}

function Plate({ spec, index }: { spec: Specimen; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, "400px", true);
  const [Demo, setDemo] = useState<ComponentType | null>(null);

  useEffect(() => {
    if (!near) return;
    let alive = true;
    const cancel = enqueueMount(() => {
      void loadDemo(spec.entry)?.then((m) => {
        if (alive) setDemo(() => m.default);
      });
    });
    return () => {
      alive = false;
      cancel();
    };
  }, [near, spec.entry]);

  const { name, title } = spec.entry;
  return (
    <article
      ref={ref}
      data-plate
      aria-label={title ?? name}
      style={{ gridColumn: `span ${spec.cols}`, gridRow: `span ${spec.rows}`, fontFamily: "var(--type-body)" }}
      className="relative flex min-w-0 flex-col border border-line bg-card text-card-foreground"
    >
      <Crops />
      <header className="flex h-8 shrink-0 items-center gap-2 border-b border-line px-3 text-[11px] text-muted-foreground">
        <span className="tabular-nums">{String(index + 1).padStart(2, "0")}</span>
        <span className="font-medium text-foreground">{title ?? name}</span>
        <span className="ml-auto">{kindOf(spec.entry)}</span>
      </header>
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4">
        {Demo ? (
          <Contain>
            <Demo />
          </Contain>
        ) : (
          <span className="size-1.5 rounded-full bg-line-strong" aria-hidden />
        )}
      </div>
      <footer className="flex h-7 shrink-0 items-center gap-2 border-t border-line px-3 text-[10.5px] text-muted-foreground">
        <code className="truncate font-mono">{installCommand(name)}</code>
        <span className="ml-auto shrink-0 tabular-nums">
          {span(spec.cols, COL)} × {span(spec.rows, ROW)}
        </span>
      </footer>
    </article>
  );
}

function TitleBlock({ shown, cols }: { shown: number; cols: number }) {
  const { theme } = useTheme();
  const skin = SKINS.find((s) => s.id === theme.skin)?.name ?? theme.skin;
  const palette = PALETTES.find((p) => p.id === theme.palette)?.name ?? theme.palette;
  const rows: [string, string][] = [
    ["Sheet", "Bibz UI specimens"],
    ["Style", skin],
    ["Palette", palette],
    ["Plates", `${shown} of ${TOTAL}`],
    ["Scale", "1 : 1, live"],
    ["Mode", theme.mode],
  ];
  return (
    <aside
      style={{
        gridColumn: cols > 2 ? `${cols - 1} / span 2` : "span 2",
        gridRow: cols > 2 ? 1 : undefined,
        fontFamily: "var(--type-body)",
      }}
      className="relative grid grid-cols-2 border border-line-strong bg-background text-foreground"
      aria-label="Sheet details"
    >
      <Crops />
      {rows.map(([k, v], i) => (
        <div
          key={k}
          className={cn(
            "flex flex-col justify-center gap-1 px-4",
            i % 2 === 0 && "border-r border-line",
            i < 4 && "border-b border-line",
          )}
        >
          <span className="text-[11px] text-muted-foreground">{k}</span>
          <span className="truncate text-sm font-medium">{v}</span>
        </div>
      ))}
    </aside>
  );
}

function Rulers({ width, height, cols }: { width: number; height: number; cols: number }) {
  const ticks = "repeating-linear-gradient(to right, var(--line-strong) 0 1px, transparent 1px 8px)";
  const ticksV = "repeating-linear-gradient(to bottom, var(--line-strong) 0 1px, transparent 1px 8px)";
  const rows = Math.max(1, Math.floor((height + GAP) / (ROW + GAP)));
  return (
    <>
      <div aria-hidden className="absolute left-0 h-6 text-[10px] text-muted-foreground" style={{ top: -RULER, width }}>
        <div className="absolute inset-x-0 bottom-0 h-1.5 opacity-70" style={{ backgroundImage: ticks }} />
        {Array.from({ length: cols + 1 }, (_, i) => {
          const x = Math.min(width, i * (COL + GAP));
          return (
            <span key={i} className="absolute bottom-0 flex h-full items-start" style={{ left: x }}>
              <span className="absolute bottom-0 h-full w-px bg-line-strong" />
              <span className="pl-1.5 tabular-nums">{x}</span>
            </span>
          );
        })}
      </div>
      <div
        aria-hidden
        className="absolute top-0 w-6 text-[10px] text-muted-foreground"
        style={{ left: -RULER, height }}
      >
        <div className="absolute inset-y-0 right-0 w-1.5 opacity-70" style={{ backgroundImage: ticksV }} />
        {Array.from({ length: rows + 1 }, (_, i) => {
          const y = Math.min(height, i * (ROW + GAP));
          return (
            <span key={i} className="absolute right-0 h-px w-full bg-line-strong" style={{ top: y }}>
              <span className="absolute top-1 left-0 tabular-nums [writing-mode:vertical-rl]">{y}</span>
            </span>
          );
        })}
      </div>
    </>
  );
}

// ── the wave ────────────────────────────────────────────────────────────────

const SCOPE_PROPS = [
  "--custom-h",
  "--custom-c",
  "--texture-gain",
  "--dither-gain",
  "--type-body",
  "--type-display",
  "--type-code",
];

function clearScope(el: HTMLElement) {
  el.removeAttribute("data-skin");
  el.removeAttribute("data-palette");
  el.removeAttribute("data-motion");
  el.classList.remove("dark");
  for (const p of SCOPE_PROPS) el.style.removeProperty(p);
  el.style.removeProperty("color-scheme");
}

export function styleTheme(current: Theme, skin: SkinId): Theme {
  const meta = SKINS.find((s) => s.id === skin);
  const palette = (meta && "palette" in meta ? meta.palette : "default") as Theme["palette"];
  return { ...current, skin, palette, fonts: { body: "style", display: "style", code: "style" } };
}

// ── the hero ────────────────────────────────────────────────────────────────

interface Pose {
  rx: number;
  rz: number;
  tx: number;
  ty: number;
  s: number;
}

export function Hero() {
  const { theme, setTheme } = useTheme();
  const reduced = useReducedMotion();
  const wide = useMedia("(min-width: 1280px)");
  const mid = useMedia("(min-width: 768px)");
  const cols = wide ? 6 : mid ? 4 : 2;
  const specs = SPECIMENS.slice(0, wide ? SPECIMENS.length : mid ? 20 : 9);
  const boardWidth = span(cols, COL);

  const [straight, setStraight] = useState(false);
  const [waving, setWaving] = useState<SkinId | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const [boardHeight, setBoardHeight] = useState(0);
  const live = useInView(stageRef, "0px");

  // Board height (transforms do not change layout size).
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoardHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The pose: a rest pose per layout, the pointer's lean, a slow drift.
  const state = useRef({ px: 0, py: 0, hold: false, straight, pose: null as Pose | null });
  state.current.straight = straight;

  const target = useCallback(
    (t: number): Pose => {
      const stage = stageRef.current;
      const w = stage?.clientWidth ?? 1200;
      const h = stage?.clientHeight ?? 800;
      const bh = boardHeight || 1200;
      const { px, py } = state.current;
      if (state.current.straight) {
        const s = Math.min(1, (w - 48) / (boardWidth + RULER));
        const overflow = Math.max(0, bh * s - (h - 180));
        const top = (mid ? 92 : 40) + (bh * s) / 2 - h / 2;
        return { rx: 0, rz: 0, tx: (RULER * s) / 2, ty: top - ((py + 1) / 2) * overflow, s };
      }
      if (!mid) return { rx: 24, rz: -10, tx: 10, ty: 36, s: 0.6 };
      const drift = reduced ? 0 : 1;
      const S = wide ? 0.56 : 0.5;
      return {
        rx: 44 - py * 4,
        rz: -24 + px * 3.5 + Math.sin(t * 0.11) * 1.4 * drift,
        tx: w * (wide ? 0.25 : 0.16) + Math.sin(t * 0.07) * 18 * drift,
        ty: bh * 0.2 * S - h * 0.02 + Math.cos(t * 0.09) * 12 * drift,
        s: S,
      };
    },
    [boardHeight, boardWidth, mid, wide, reduced],
  );

  const write = useCallback((p: Pose) => {
    const el = boardRef.current;
    if (!el) return;
    el.style.transform = `translate(-50%, ${el.dataset.pin === "top" ? "0" : "-50%"}) translate3d(${p.tx.toFixed(1)}px, ${p.ty.toFixed(1)}px, 0) rotateX(${p.rx.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale(${p.s.toFixed(3)})`;
  }, []);

  // Reduced motion: one static pose, no loop.
  useEffect(() => {
    if (!reduced) return;
    state.current.px = 0;
    state.current.py = 0;
    const p = target(0);
    const flatish = state.current.straight ? p : { ...p, rx: p.rx * 0.45, rz: p.rz * 0.4 };
    state.current.pose = flatish;
    write(flatish);
  }, [reduced, target, write, straight]);

  useEffect(() => {
    if (reduced || !live) return;
    const board = boardRef.current;
    if (!board) return;
    board.style.willChange = "transform";
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      state.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.py = (e.clientY / window.innerHeight) * 2 - 1;
      state.current.hold = !!(e.target as Element | null)?.closest?.("[data-plate]");
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = target((now - t0) / 1000);
      const cur = state.current.pose ?? goal;
      // Over a plate the board holds still, so a control does not slide away from the pointer.
      const k = state.current.hold ? 0 : 1 - Math.exp(-dt * (state.current.straight ? 7 : 3.2));
      const next: Pose = {
        rx: cur.rx + (goal.rx - cur.rx) * k,
        rz: cur.rz + (goal.rz - cur.rz) * k,
        tx: cur.tx + (goal.tx - cur.tx) * k,
        ty: cur.ty + (goal.ty - cur.ty) * k,
        s: cur.s + (goal.s - cur.s) * k,
      };
      state.current.pose = next;
      write(next);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      board.style.willChange = "";
    };
  }, [reduced, live, target, write]);

  const pick = useCallback(
    (skin: SkinId, from: { x: number; y: number }) => {
      if (waving || skin === theme.skin) return;
      const next = styleTheme(theme, skin);
      const board = boardRef.current;
      if (reduced || !board) {
        setTheme(next);
        return;
      }
      const plates = [...board.querySelectorAll<HTMLElement>("[data-plate]")];
      if (!plates.length) {
        setTheme(next);
        return;
      }
      setWaving(skin);
      // One batch of reads: where each plate is on screen and on the board.
      const rects = plates.map((p) => p.getBoundingClientRect());
      const local = plates.map((p) => ({ x: p.offsetLeft + p.offsetWidth / 2, y: p.offsetTop + p.offsetHeight / 2 }));
      let origin = 0;
      let best = Number.POSITIVE_INFINITY;
      rects.forEach((r, i) => {
        const d = Math.hypot(r.left + r.width / 2 - from.x, r.top + r.height / 2 - from.y);
        if (d < best) {
          best = d;
          origin = i;
        }
      });
      const o = local[origin] ?? { x: 0, y: 0 };
      const dist = local.map((l) => Math.hypot(l.x - o.x, l.y - o.y));
      const far = Math.max(...dist, 1);
      const PER_PX = 0.5;

      const ring = ringRef.current;
      if (ring) {
        ring.style.left = `${o.x}px`;
        ring.style.top = `${o.y}px`;
        // The front travels at the plates' pace: a plate starts turning as the ring reaches it.
        const circle = ring.querySelector("circle");
        if (circle) animate(circle, { r: [0, far + 120], duration: (far + 120) * PER_PX, ease: "linear" });
        animate(ring, {
          opacity: [
            { to: 1, duration: 60 },
            { to: 0, duration: far * PER_PX + 300, ease: "inQuad" },
          ],
        });
      }

      let landed = 0;
      plates.forEach((plate, i) => {
        plate.style.willChange = "transform";
        animate(plate, {
          rotateY: [0, 90],
          z: [0, 60],
          duration: 230,
          delay: (dist[i] ?? 0) * PER_PX,
          ease: "inQuad",
          onComplete: () => {
            applyTheme(plate, next);
            animate(plate, {
              rotateY: [-90, 0],
              z: [60, 0],
              duration: 520,
              ease: "outBack(1.3)",
              onComplete: () => {
                plate.style.willChange = "";
                landed += 1;
                if (landed === plates.length) {
                  setTheme(next);
                  requestAnimationFrame(() => {
                    for (const p of plates) clearScope(p);
                    setWaving(null);
                  });
                }
              },
            });
          },
        });
      });
    },
    [waving, theme, reduced, setTheme],
  );

  return (
    <section className="relative isolate flex flex-col overflow-hidden border-b border-line md:block md:h-[calc(100svh-3.5rem)] md:min-h-[640px]">
      {/* The stage: under the copy on a laptop, below it on a phone. */}
      <div
        ref={stageRef}
        className="relative h-[480px] overflow-hidden md:absolute md:inset-0 md:h-auto max-md:order-3"
        style={{ perspective: mid ? 2200 : 1400, perspectiveOrigin: "55% 35%" }}
      >
        <div
          ref={boardRef}
          data-pin={mid ? "center" : "top"}
          className="absolute left-1/2 [transform-style:preserve-3d]"
          style={{ width: boardWidth, top: mid ? "50%" : 0, transformOrigin: mid ? "50% 50%" : "50% 0" }}
        >
          <div
            aria-hidden
            className="absolute -inset-y-16 -right-10 -left-16 border border-line bg-muted/30"
            style={{ boxShadow: "0 60px 120px -40px color-mix(in oklab, var(--foreground) 22%, transparent)" }}
          />
          <Rulers width={boardWidth} height={boardHeight} cols={cols} />
          <div
            className="grid [grid-auto-flow:dense] [transform-style:preserve-3d]"
            style={{ gridTemplateColumns: `repeat(${cols}, ${COL}px)`, gridAutoRows: ROW, gap: GAP }}
          >
            {specs.map((s, i) => (
              <Plate key={s.entry.name} spec={s} index={i} />
            ))}
            <TitleBlock shown={specs.length} cols={cols} />
          </div>
          <svg
            ref={ringRef}
            aria-hidden
            viewBox="0 0 40 40"
            className="pointer-events-none absolute -mt-5 -ml-5 size-10 overflow-visible text-primary opacity-0"
          >
            <circle
              cx="20"
              cy="20"
              r="0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </div>
      </div>

      {/* Scrim: keeps the copy readable over the sheet, from the theme's own ground. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 z-10 hidden transition-opacity duration-500 md:block",
          straight && "opacity-0",
        )}
        style={{
          background:
            "linear-gradient(100deg, var(--background) 0%, var(--background) 26%, color-mix(in oklab, var(--background) 70%, transparent) 40%, transparent 58%)",
        }}
      />

      <div
        className={cn(
          "relative z-20 flex flex-col px-4 pt-8 pb-6 transition-opacity duration-500 md:absolute md:top-0 md:left-0 md:max-w-[34rem] md:px-10 md:pt-[9vh] max-md:order-1",
          straight && "md:pointer-events-none md:opacity-0",
        )}
      >
        <p className="text-sm text-muted-foreground">
          <span className="font-mono text-foreground">@bibz</span>, a shadcn registry for React
        </p>
        <h1 className="mt-4 text-[2.5rem] leading-[0.98] font-semibold tracking-tight type-display text-balance sm:text-[4rem]">
          Change the style. Every component follows.
        </h1>
        <p className="mt-4 max-w-[30rem] leading-relaxed md:mt-5 md:text-[1.0625rem] text-muted-foreground text-pretty">
          {TOTAL} components, each built from small parts and copied into your project with the shadcn CLI. The sheet
          you see is live: every plate is the real component. Pick a style below and watch it travel.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link to="/components">
              Browse components <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/theme">Build a theme</Link>
          </Button>
        </div>
      </div>

      <StyleDock
        current={theme.skin}
        waving={waving}
        straight={straight}
        onPick={pick}
        onStraight={() => setStraight((v) => !v)}
      />
    </section>
  );
}

function StyleDock({
  current,
  waving,
  straight,
  onPick,
  onStraight,
}: {
  current: SkinId;
  waving: SkinId | null;
  straight: boolean;
  onPick: (skin: SkinId, from: { x: number; y: number }) => void;
  onStraight: () => void;
}) {
  return (
    <div className="relative z-30 px-4 pb-4 md:absolute md:bottom-8 md:left-10 md:px-0 md:pb-0 max-md:order-2">
      <div className="flex max-w-full flex-col gap-2 md:inline-flex rounded-(--card-radius) border border-line bg-background/90 p-2 shadow-(--card-shadow) backdrop-blur-md">
        <div className="flex items-center justify-between px-2 pt-1 text-xs text-muted-foreground">
          <span id="style-dock-label">Style of the whole library</span>
          <button
            type="button"
            onClick={onStraight}
            aria-pressed={straight}
            className="hidden items-center gap-1.5 rounded-sm px-1.5 py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:inline-flex"
          >
            {straight ? <Scan className="size-3.5" /> : <Square className="size-3.5" />}
            {straight ? "Back to perspective" : "View face on"}
          </button>
        </div>
        <div
          role="radiogroup"
          aria-labelledby="style-dock-label"
          className="flex gap-1 overflow-x-auto max-md:-mx-2 max-md:px-2 md:flex-wrap"
        >
          {SKINS.map((s) => {
            const on = s.id === current;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={!!waving}
                title={s.description}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onPick(s.id, { x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2 });
                }}
                className={cn(
                  "group inline-flex h-9 shrink-0 items-center gap-2 rounded-(--control-radius,0.5rem) border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-progress",
                  on
                    ? "border-foreground bg-foreground text-background"
                    : "border-transparent hover:border-line hover:bg-accent",
                  waving === s.id && "border-primary",
                )}
              >
                <span className="flex -space-x-1" aria-hidden>
                  {s.swatch.map((c) => (
                    <span key={c} className="size-3 rounded-full ring-1 ring-line" style={{ background: c }} />
                  ))}
                </span>
                {s.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
