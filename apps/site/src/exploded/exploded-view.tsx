/**
 * ExplodedView — takes a live component apart in depth.
 *
 * Give it any rendered component as children. It finds the parts in the DOM
 * (every Bibz part names itself with `data-slot="<component>-<part>"`), lifts
 * each one on its own layer above the part that contains it, and pins a
 * numbered callout on the first instance of each part. Nothing is cloned: the
 * component stays live and interactive while it is apart.
 *
 * Props: `trigger` — what drives the explosion: `toggle` (`open`), `hover`,
 * `scroll` (progress through `scrollRef`, a tall section) or `manual`
 * (`amount`, 0–1); `active` / `onActiveChange` — the highlighted part;
 * `onParts` — the parts found, for a list beside the view; `depth` — the
 * largest gap between two layers, in px.
 *
 * Without named parts (a button is one element) it falls back on the DOM
 * structure. Parts rendered in a portal after an interaction inside the view
 * (a menu, a dialog) are listed and outlined where they are, not lifted.
 * Reduced motion: a still, half-open view; no animation.
 */
import { animate, type JSAnimation } from "animejs";
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/registry/core/lib/utils";
import { useMotionRoles } from "@/registry/motion/lib/anime";

export interface ExplodedPart {
  /** The part's name: its `data-slot`, or a tag name in the structural fallback. */
  readonly name: string;
  /** Callout number, from 1, in document order. */
  readonly n: number;
  /** Nesting among the parts: 0 for the outermost. */
  readonly level: number;
  /** How many elements carry this name. */
  readonly count: number;
  /** Rendered outside the view (a Radix portal): listed, not lifted. */
  readonly portal: boolean;
}

export interface ExplodedInfo {
  /** `slots`: named parts were found. `structure`: none (or one), the DOM tree is shown instead. */
  readonly source: "slots" | "structure";
  /** The component's single `data-slot`, when it has exactly one. */
  readonly single?: string;
}

export interface ExplodedViewProps {
  readonly children: ReactNode;
  readonly trigger?: "toggle" | "hover" | "scroll" | "manual";
  /** `toggle`: taken apart or assembled. */
  readonly open?: boolean;
  /** `manual`: 0 assembled, 1 fully apart. */
  readonly amount?: number;
  /** `scroll`: the tall section whose crossing assembles the component. */
  readonly scrollRef?: RefObject<HTMLElement | null>;
  readonly active?: string | null;
  readonly onActiveChange?: (name: string | null) => void;
  readonly onParts?: (parts: readonly ExplodedPart[], info: ExplodedInfo) => void;
  readonly depth?: number;
  readonly className?: string;
  /** Classes of the element that wraps the component (its width, its padding). */
  readonly stageClassName?: string;
}

/** The half-open amount shown when nothing may move. */
const STILL = 0.6;
const MAX_STRUCTURE_PARTS = 40;
const MAX_STRUCTURE_DEPTH = 5;
const SKIP = new Set(["SCRIPT", "STYLE", "TEMPLATE", "BR", "WBR", "DEFS", "TITLE"]);

interface Spot {
  readonly name: string;
  readonly n: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Found {
  readonly el: HTMLElement | SVGElement;
  readonly name: string;
  readonly level: number;
  /** Layers above the ground, counting only what really sits in 3D. */
  readonly abs: number;
  readonly lifted: boolean;
  readonly portal: boolean;
}

const isBox = (n: Element): n is HTMLElement | SVGElement => n instanceof HTMLElement || n instanceof SVGElement;

const shown = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Properties that force an element to flatten its children, and that cannot be lifted for the view. */
function flattensForGood(cs: CSSStyleDeclaration): boolean {
  const scrolls = (v: string) => v === "auto" || v === "scroll";
  return (
    scrolls(cs.overflowX) ||
    scrolls(cs.overflowY) ||
    Number.parseFloat(cs.opacity) < 1 ||
    cs.filter !== "none" ||
    cs.clipPath !== "none" ||
    (cs.maskImage !== "none" && cs.maskImage !== "") ||
    cs.mixBlendMode !== "normal" ||
    /paint|strict|content/.test(cs.contain)
  );
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function ExplodedView({
  children,
  trigger = "toggle",
  open = true,
  amount = 1,
  scrollRef,
  active = null,
  onActiveChange,
  onParts,
  depth = 64,
  className,
  stageClassName,
}: ExplodedViewProps) {
  const roles = useMotionRoles();
  const reduced = roles.reduced;
  const scene = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [spots, setSpots] = useState<readonly Spot[]>([]);
  const [step, setStep] = useState(depth);
  const found = useRef<readonly Found[]>([]);
  const current = useRef<number | null>(null);
  const onPartsRef = useRef(onParts);
  onPartsRef.current = onParts;
  const activeRef = useRef(active);
  const outlineRef = useRef<() => void>(() => {});

  // ── the amount: one custom property drives every layer, the tilt and the outlines ──
  const paint = (e: number) => {
    current.current = e;
    const el = scene.current;
    if (!el) return;
    el.style.setProperty("--e", e.toFixed(4));
    el.style.setProperty("--rx", `${(50 * e).toFixed(2)}deg`);
    el.style.setProperty("--rz", `${(-32 * e).toFixed(2)}deg`);
  };

  const [hovered, setHovered] = useState(false);
  const target =
    trigger === "manual"
      ? Math.min(1, Math.max(0, amount))
      : trigger === "toggle"
        ? open
          ? reduced
            ? STILL
            : 1
          : 0
        : trigger === "hover"
          ? reduced
            ? STILL
            : hovered
              ? 1
              : 0
          : STILL;
  if (current.current === null) current.current = target;

  useLayoutEffect(() => {
    if (trigger === "scroll" && !reduced) return;
    if (reduced || trigger === "manual") {
      paint(target);
      return;
    }
    const state = { e: current.current ?? target };
    const anim: JSAnimation = animate(state, {
      e: target,
      duration: roles.duration.slower * 1.6,
      ease: roles.ease.emphasized,
      onUpdate: () => paint(state.e),
    });
    return () => {
      anim.cancel();
    };
  }, [target, trigger, reduced, roles]);

  useEffect(() => {
    const section = scrollRef?.current;
    const el = scene.current;
    if (trigger !== "scroll" || reduced || !section || !el) return;
    let raf = 0;
    let near = false;
    let last = -1;
    const tick = () => {
      raf = near ? requestAnimationFrame(tick) : 0;
      const r = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      const e = 1 - smooth(0.2, 0.8, p);
      if (Math.abs(e - last) < 0.0005) return;
      last = e;
      paint(e);
    };
    const io = new IntersectionObserver(([entry]) => {
      near = entry?.isIntersecting === true;
      if (near && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(section);
    tick();
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [trigger, reduced, scrollRef]);

  // ── finding the parts ──
  useLayoutEffect(() => {
    const root = stage.current;
    const sceneEl = scene.current;
    if (!root || !sceneEl) return;
    const saved = new Map<HTMLElement | SVGElement, Record<string, string>>();
    const portals = new Set<Element>();
    let interacted = -1e9;
    let raf = 0;

    const set = (el: HTMLElement | SVGElement, prop: string, value: string) => {
      let prev = saved.get(el);
      if (!prev) {
        prev = {};
        saved.set(el, prev);
      }
      if (!(prop in prev)) prev[prop] = el.style.getPropertyValue(prop);
      el.style.setProperty(prop, value);
    };
    const restore = () => {
      for (const [el, props] of saved) {
        for (const [prop, value] of Object.entries(props)) {
          if (value) el.style.setProperty(prop, value);
          else el.style.removeProperty(prop);
        }
      }
      saved.clear();
    };

    const scan = () => {
      raf = 0;
      restore();
      // A component taller or wider than its box (a full-height layout) is given the room it takes,
      // so the ground and the tilt are those of what is really drawn.
      root.style.minWidth = "";
      root.style.minHeight = "";
      if (root.scrollHeight > root.offsetHeight + 1) root.style.minHeight = `${root.scrollHeight}px`;
      if (root.scrollWidth > root.offsetWidth + 1) root.style.minWidth = `${root.scrollWidth}px`;
      // Measure with the scene flat and face on: boxes are then plain rectangles.
      const e = current.current ?? 0;
      paint(0);
      const rootRect = root.getBoundingClientRect();
      const scale = rootRect.width / Math.max(1, root.offsetWidth);

      let source: ExplodedInfo["source"] = "slots";
      let els = [...root.querySelectorAll("[data-slot]")].filter(isBox).filter(shown);
      const names = new Set(els.map((el) => el.dataset.slot));
      const single = names.size === 1 ? [...names][0] : undefined;
      if (names.size <= 1) {
        source = "structure";
        els = [];
        const walk = (node: Element, d: number) => {
          for (const child of node.children) {
            if (els.length >= MAX_STRUCTURE_PARTS) return;
            if (!isBox(child) || SKIP.has(child.tagName.toUpperCase()) || !shown(child)) continue;
            // An icon is one part: its paths are not.
            els.push(child);
            if (d < MAX_STRUCTURE_DEPTH && !(child instanceof SVGElement)) walk(child, d + 1);
          }
        };
        walk(root, 0);
      }

      const set_ = new Set<Element>(els);
      // An element flattens its children for good when it scrolls, fades, filters… or when it
      // clips and really cuts something off (a progress bar's indicator). A clip that cuts
      // nothing is dropped for the time of the view instead, further down.
      const flat = new Map<Element, boolean>();
      const flattens = (n: Element) => {
        let v = flat.get(n);
        if (v === undefined) {
          const cs = getComputedStyle(n);
          v = flattensForGood(cs);
          if (!v && (cs.overflowX === "hidden" || cs.overflowY === "hidden")) {
            const box = n.getBoundingClientRect();
            v = els.some((el) => {
              if (el === n || !n.contains(el)) return false;
              const r = el.getBoundingClientRect();
              return (
                r.left < box.left - 1 || r.top < box.top - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1
              );
            });
          }
          flat.set(n, v);
        }
        return v;
      };
      const nameOf = (el: HTMLElement | SVGElement) =>
        el.dataset.slot ?? el.getAttribute("role") ?? el.tagName.toLowerCase();
      const list: Found[] = [];
      const byEl = new Map<Element, Found>();
      for (const el of els) {
        let parent: Found | undefined;
        let lifted = true;
        for (let n = el.parentElement; n && n !== root; n = n.parentElement) {
          if (set_.has(n)) {
            parent = byEl.get(n);
            if (parent && !parent.lifted) lifted = false;
            break;
          }
          if (flattens(n)) lifted = false;
        }
        // A part that flattens its own children still lifts; its children then ride on it.
        if (parent && flattens(parent.el)) lifted = false;
        const f: Found = {
          el,
          name: nameOf(el),
          level: parent ? parent.level + 1 : 0,
          abs: lifted ? (parent ? parent.abs + 1 : 1) : (parent?.abs ?? 0),
          lifted,
          portal: false,
        };
        list.push(f);
        byEl.set(el, f);
      }
      for (const host of portals) {
        const inside = [host, ...host.querySelectorAll("[data-slot]")].filter(
          (el): el is HTMLElement | SVGElement => isBox(el) && el.dataset.slot !== undefined && shown(el),
        );
        const levels = new Map<Element, number>();
        for (const el of inside) {
          let level = 0;
          for (let n = el.parentElement; n && n !== host.parentElement; n = n.parentElement) {
            const up = levels.get(n);
            if (up !== undefined) {
              level = up + 1;
              break;
            }
          }
          levels.set(el, level);
          list.push({ el, name: el.dataset.slot ?? "", level, abs: 0, lifted: false, portal: true });
        }
      }

      const top = Math.max(1, ...list.map((f) => f.abs));
      const gap = Math.min(depth, 230 / top);

      // Positions first (reads), then the styles (writes).
      const first = new Map<string, { f: Found; x: number; y: number }>();
      const counts = new Map<string, number>();
      for (const f of list) {
        counts.set(f.name, (counts.get(f.name) ?? 0) + 1);
        if (first.has(f.name)) continue;
        const r = f.el.getBoundingClientRect();
        first.set(f.name, { f, x: (r.left - rootRect.left) / scale, y: (r.top - rootRect.top) / scale });
      }
      const translate = new Map<Found, string>();
      for (const f of list) {
        if (!f.lifted) continue;
        const t = getComputedStyle(f.el).translate;
        const [x = "0px", y = "0px"] = t && t !== "none" ? t.split(" ") : [];
        translate.set(f, `${x} ${y} calc(var(--e) * ${gap.toFixed(2)}px)`);
      }
      for (const [f, t] of translate) {
        set(f.el, "translate", t);
        set(f.el, "transform-style", "preserve-3d");
      }
      // Every element between a lifted part and the scene must pass the depth through: it keeps
      // the 3D context, and drops what would flatten it for as long as the view is mounted.
      const opened = new Set<Element>();
      for (const f of translate.keys()) {
        for (let n = f.el.parentElement; n && n !== root && !opened.has(n); n = n.parentElement) {
          opened.add(n);
          if (!isBox(n)) continue;
          set(n, "transform-style", "preserve-3d");
          const cs = getComputedStyle(n);
          if (cs.overflowX === "hidden" || cs.overflowY === "hidden") set(n, "overflow", "visible");
          if (cs.isolation === "isolate") set(n, "isolation", "auto");
          if (cs.backdropFilter && cs.backdropFilter !== "none") {
            set(n, "backdrop-filter", "none");
            set(n, "-webkit-backdrop-filter", "none");
          }
        }
      }
      found.current = list;
      outline();
      fit(top * gap);
      paint(e);

      const parts: ExplodedPart[] = [...first.values()].map(({ f }, i) => ({
        name: f.name,
        n: i + 1,
        level: f.level,
        count: counts.get(f.name) ?? 1,
        portal: f.portal,
      }));
      setStep(gap);
      setSpots(
        [...first.values()]
          .map(({ f, x, y }, i) => ({ name: f.name, n: i + 1, x, y, z: f.abs, portal: f.portal }))
          .filter((s) => !s.portal),
      );
      onPartsRef.current?.(parts, { source, single });
    };

    // The tilted, opened component must fit the box: its footprint once rotated, plus the stack's height.
    const fit = (stack: number) => {
      const t = tilt.current;
      const w = root.offsetWidth;
      const h = root.offsetHeight;
      if (!t || !w || !h) return;
      const s = Math.max(
        0.2,
        Math.min(
          1,
          (sceneEl.clientWidth - 72) / ((w * 0.85 + h * 0.53) * 1.08),
          (sceneEl.clientHeight - 56) / ((w * 0.53 + h * 0.85) * 0.72 + stack * 0.8),
        ),
      );
      t.style.scale = String(s);
      sceneEl.style.setProperty("--x-scale", s.toFixed(4));
      // The layers rise towards the viewer: the ground moves down so the stack stays centred.
      sceneEl.style.setProperty("--x-rise", `${(stack * 0.3 * s).toFixed(1)}px`);
    };

    const outline = () => {
      const on = activeRef.current;
      for (const f of found.current) {
        const hot = on !== null && f.name === on;
        if (f.portal && !hot) {
          // A portal's parts are outlined only while pointed at.
          const prev = saved.get(f.el);
          for (const prop of ["outline", "outline-offset"]) {
            if (!prev || !(prop in prev)) continue;
            if (prev[prop]) f.el.style.setProperty(prop, prev[prop]);
            else f.el.style.removeProperty(prop);
            delete prev[prop];
          }
          continue;
        }
        set(
          f.el,
          "outline",
          hot
            ? "2px solid var(--primary)"
            : "1px dashed color-mix(in oklab, var(--foreground) calc(var(--e) * 42%), transparent)",
        );
        set(f.el, "outline-offset", "2px");
      }
    };
    outlineRef.current = outline;

    // At most a few scans a second: a component that rewrites itself all the time (a ticker,
    // a marquee) must not make the view re-measure on every frame.
    let last = -1e9;
    let timer = 0;
    const schedule = () => {
      if (raf || timer) return;
      const wait = 220 - (performance.now() - last);
      const run = () => {
        timer = 0;
        raf = requestAnimationFrame(() => {
          last = performance.now();
          scan();
        });
      };
      if (wait <= 0) run();
      else timer = window.setTimeout(run, wait);
    };
    const isElement = (n: Node) => n.nodeType === Node.ELEMENT_NODE;
    const mo = new MutationObserver((records) => {
      // Text that changes is not a part that changes.
      const structural = records.some(
        (r) => r.type === "attributes" || [...r.addedNodes].some(isElement) || [...r.removedNodes].some(isElement),
      );
      if (structural) schedule();
    });
    mo.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "aria-expanded", "hidden", "open"],
    });
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    ro.observe(sceneEl);

    // Portals: what lands in <body> right after an interaction inside the view belongs to it.
    const touch = () => {
      interacted = performance.now();
    };
    root.addEventListener("pointerdown", touch, true);
    root.addEventListener("keydown", touch, true);
    const body = new MutationObserver((records) => {
      let changed = false;
      for (const rec of records) {
        for (const node of rec.addedNodes) {
          if (!(node instanceof Element) || performance.now() - interacted > 1500) continue;
          if (node.matches("[data-slot]") || node.querySelector("[data-slot]")) {
            portals.add(node);
            changed = true;
          }
        }
        for (const node of rec.removedNodes) if (node instanceof Element && portals.delete(node)) changed = true;
      }
      if (changed) schedule();
    });
    body.observe(document.body, { childList: true });

    scan();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      mo.disconnect();
      ro.disconnect();
      body.disconnect();
      root.removeEventListener("pointerdown", touch, true);
      root.removeEventListener("keydown", touch, true);
      restore();
      found.current = [];
    };
  }, [depth]);

  // ── the highlighted part ──
  useEffect(() => {
    activeRef.current = active;
    outlineRef.current();
  }, [active]);

  return (
    <div
      ref={scene}
      data-slot="exploded-view"
      className={cn("relative flex items-center justify-center", className)}
      style={{ perspective: 1700, "--e": "1", "--rx": "50deg", "--rz": "-32deg" } as CSSProperties}
      onPointerEnter={trigger === "hover" ? () => setHovered(true) : undefined}
      onPointerLeave={trigger === "hover" ? () => setHovered(false) : undefined}
      onFocus={trigger === "hover" ? () => setHovered(true) : undefined}
      onBlur={trigger === "hover" ? () => setHovered(false) : undefined}
    >
      <div
        ref={tilt}
        className="relative [transform-style:preserve-3d]"
        style={{
          transform: "rotateX(var(--rx)) rotateZ(var(--rz))",
          translate: "0 calc(var(--e) * var(--x-rise, 0px))",
        }}
      >
        <div
          aria-hidden
          data-slot="exploded-view-ground"
          className="pointer-events-none absolute -inset-3 border border-dashed border-line-strong"
          style={{ opacity: "var(--e)" }}
        />
        <div
          ref={stage}
          data-slot="exploded-view-stage"
          className={cn("relative [transform-style:preserve-3d]", stageClassName)}
        >
          {children}
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
          {spots.map((s) => {
            const hot = active === s.name;
            return (
              <span
                key={s.name}
                data-slot="exploded-view-callout"
                onPointerEnter={() => onActiveChange?.(s.name)}
                onPointerLeave={() => onActiveChange?.(null)}
                className={cn(
                  "pointer-events-auto absolute flex h-6 min-w-6 items-center justify-center gap-1.5 rounded-full border px-1.5 font-mono text-[11px] font-medium whitespace-nowrap tabular-nums shadow-sm transition-colors",
                  hot
                    ? "z-10 border-primary bg-primary text-primary-foreground"
                    : "border-line-strong bg-background text-foreground",
                )}
                style={{
                  left: s.x,
                  top: s.y,
                  transform: `translate(-50%, -50%) translateZ(calc(var(--e) * ${(s.z * step).toFixed(2)}px + 2px)) scale(calc(1 / var(--x-scale, 1)))`,
                }}
              >
                {s.n}
                {hot && <span className="pr-0.5">{s.name}</span>}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** `card-header` → `CardHeader`: the component a part is usually written as. */
export const partComponent = (name: string) =>
  name
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
