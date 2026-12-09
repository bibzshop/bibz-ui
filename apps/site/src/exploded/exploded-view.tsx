/**
 * ExplodedView — takes a live component apart in depth.
 *
 * Give it any rendered component as children. It finds the parts in the DOM
 * (every Bibz part names itself with `data-slot="<component>-<part>"`), lifts
 * each one on its own layer above the part that contains it, and pins a
 * numbered callout on the first instance of each part. Nothing is cloned: the
 * component stays live while it is apart. Repeated parts (forty table cells)
 * share one layer, one callout and one line in the list.
 *
 * Props: `trigger` — what drives the explosion: `toggle` (`open`), `hover`,
 * `scroll` (progress through `scrollRef`, a tall section) or `manual`
 * (`amount`, 0–1); `active` / `onActiveChange` — the highlighted part;
 * `onParts` — the parts found, for a list beside the view; `depth` — the
 * largest gap between two layers, in px.
 *
 * Exploring (all optional): `orbit` — drag to turn, shift-drag or two fingers
 * to move, pinch or ⌘/ctrl-wheel to zoom, arrow keys and +/−/0 on the focused
 * view; `inspect` — the component ignores the pointer: hovering a layer
 * highlights it, clicking selects it; `selected` / `onSelect` — the selected
 * part, the others dimmed; `isolate` — only the selected part's subtree is
 * apart, the rest is veiled and the camera frames it; `spread` — multiplies
 * the gap; `collapsed` — parts whose children ride on them; `controlsRef` —
 * turn, zoom, move and reset from outside.
 *
 * The exploded component is fitted to the frame by measuring it, whatever its
 * size. Callouts that would overlap try another corner, then hide (the list
 * still has them). Without named parts (a button is one element) it falls
 * back on the DOM structure. Parts rendered in a portal after an interaction
 * inside the view (a menu, a dialog) are listed and outlined where they are,
 * not lifted. Reduced motion: a still, half-open view; no animation.
 */
import { animate, type JSAnimation } from "animejs";
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/registry/core/lib/utils";
import { useMotionRoles } from "@/registry/motion/lib/anime";

/** What the DOM says about a part, read from its first instance. */
export interface PartFacts {
  readonly tag: string;
  readonly width: number;
  readonly height: number;
  readonly role?: string;
  /** Its `data-*` attributes (variant, size, state…), `data-slot` aside. */
  readonly attrs: readonly (readonly [string, string])[];
  /** The style-carrying classes it is given: colours, borders, radius, shadow, type. */
  readonly tokens: readonly string[];
  /** False when it cannot leave its parent (the parent scrolls, fades, clips…): it rides on it. */
  readonly lifted: boolean;
}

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
  /** The part that contains its first instance, for a tree. */
  readonly parent?: string | null;
  readonly facts?: PartFacts;
}

export interface ExplodedInfo {
  /** `slots`: named parts were found. `structure`: none (or one), the DOM tree is shown instead. */
  readonly source: "slots" | "structure";
  /** The component's single `data-slot`, when it has exactly one. */
  readonly single?: string;
}

/** Drives the camera from outside the view (buttons, a toolbar). */
export interface ExplodedControls {
  /** Degrees: `tilt` towards the floor, `turn` around the vertical. */
  rotate(tilt: number, turn: number): void;
  zoom(factor: number): void;
  pan(dx: number, dy: number): void;
  /** Back to the starting angle, zoom and framing. */
  reset(): void;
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
  readonly orbit?: boolean;
  readonly inspect?: boolean;
  readonly selected?: string | null;
  readonly onSelect?: (name: string | null) => void;
  readonly isolate?: boolean;
  readonly spread?: number;
  readonly collapsed?: ReadonlySet<string>;
  readonly controlsRef?: RefObject<ExplodedControls | null>;
}

/** The half-open amount shown when nothing may move. */
const STILL = 0.6;
const MAX_STRUCTURE_PARTS = 40;
const MAX_STRUCTURE_DEPTH = 5;
const SKIP = new Set(["SCRIPT", "STYLE", "TEMPLATE", "BR", "WBR", "DEFS", "TITLE"]);
const TILT = 50;
const TURN = -32;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 5;
/** What a focusable, explorable scene says it is. */
const ORBIT_A11Y = {
  role: "group",
  tabIndex: 0,
  "aria-label": "Exploded component. Arrows turn, Alt+arrows move, + and − zoom, 0 resets, Escape lets go.",
} as const;
/** How far a press may travel and still be a click. */
const SLOP = 4;
/** Where a backdrop filter may come from: a utility, an inline style, a surface role. */
const FROSTED = '[class*="backdrop"], [style*="backdrop"], [class*="surface-"], [class*="glass"]';
const TOKEN =
  /^(?:[a-z0-9-]+:)*(?:bg|text|border|ring|shadow|rounded|outline|fill|stroke|font|type|surface|divide)(?:-|$)/;

interface Spot {
  readonly name: string;
  readonly n: number;
  readonly level: number;
  /** Candidate anchors, in the stage's flat coordinates: tried in order until one does not overlap. */
  readonly at: readonly (readonly [number, number])[];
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
  /** Inside a folded part: rides on it. */
  readonly folded: boolean;
  /** Inside (or one of) the isolated part. */
  readonly hot: boolean;
  /** Its height above the ground, in px, once fully apart. */
  readonly z: number;
  readonly parent?: Found;
  /** Contains another part. */
  branch: boolean;
}

const isBox = (n: Element): n is HTMLElement | SVGElement => n instanceof HTMLElement || n instanceof SVGElement;

const shown = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Properties that force an element to flatten its children, and that cannot be lifted for the view. */
function flattensForGood(cs: CSSStyleDeclaration): boolean {
  return (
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

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function factsOf(el: HTMLElement | SVGElement, lifted: boolean, rect: DOMRect, scale: number): PartFacts {
  const attrs: [string, string][] = [];
  for (const a of el.attributes) {
    if (a.name.startsWith("data-") && a.name !== "data-slot" && attrs.length < 8) {
      attrs.push([a.name.slice(5), a.value.slice(0, 40)]);
    }
  }
  const cls = el.getAttribute("class") ?? "";
  const tokens = [...new Set(cls.split(/\s+/).filter((c) => TOKEN.test(c)))].slice(0, 14);
  return {
    tag: el.tagName.toLowerCase(),
    width: Math.round(rect.width / scale),
    height: Math.round(rect.height / scale),
    role: el.getAttribute("role") ?? undefined,
    attrs,
    tokens,
    lifted,
  };
}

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
  orbit = false,
  inspect = false,
  selected = null,
  onSelect,
  isolate = false,
  spread = 1,
  collapsed,
  controlsRef,
}: ExplodedViewProps) {
  const roles = useMotionRoles();
  const reduced = roles.reduced;
  const scene = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const [spots, setSpots] = useState<readonly Spot[]>([]);
  const [veil, setVeil] = useState<number | null>(null);
  const found = useRef<readonly Found[]>([]);
  const byEl = useRef(new Map<Element, Found>());
  const current = useRef<number | null>(null);
  const onPartsRef = useRef(onParts);
  onPartsRef.current = onParts;
  const props = useRef({ inspect, onSelect, onActiveChange, reduced });
  props.current = { inspect, onSelect, onActiveChange, reduced };
  const hotRef = useRef<{ active: string | null; selected: string | null }>({ active, selected });
  const outlineRef = useRef<() => void>(() => {});
  const placeRef = useRef<() => void>(() => {});
  const placeRaf = useRef(0);
  const chosen = useRef(new Map<string, number>());
  /** Labels follow the scene: at most one placement a frame, whatever moved it. */
  const requestPlace = () => {
    if (placeRaf.current) return;
    placeRaf.current = requestAnimationFrame(() => {
      placeRaf.current = 0;
      placeRef.current();
    });
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(placeRaf.current);
      placeRaf.current = 0;
    },
    [],
  );
  /** The user's camera: angles in degrees, zoom, move in px. */
  const view = useRef({ tilt: TILT, turn: TURN, zoom: 1, x: 0, y: 0 });
  /** The framing computed from the measured component: scale and offset. */
  const fitted = useRef({ s: 1, x: 0, y: 0 });

  // ── the amount: one custom property drives every layer, the tilt and the outlines ──
  const paint = (e: number) => {
    current.current = e;
    const el = scene.current;
    if (!el) return;
    el.style.setProperty("--e", e.toFixed(4));
    el.style.setProperty("--rx", `${(view.current.tilt * e).toFixed(2)}deg`);
    el.style.setProperty("--rz", `${(view.current.turn * e).toFixed(2)}deg`);
    requestPlace();
  };

  const applyCamera = () => {
    const c = camera.current;
    if (!c) return;
    const v = view.current;
    const f = fitted.current;
    c.style.transform =
      `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) scale(${v.zoom.toFixed(4)}) ` +
      `translate(calc(var(--e) * ${f.x.toFixed(1)}px), calc(var(--e) * ${f.y.toFixed(1)}px)) scale(${f.s.toFixed(4)})`;
    requestPlace();
  };

  // The camera glides to a new framing (an isolated part, a new angle, a reset); a drag stops it.
  const tween = useRef<JSAnimation | null>(null);
  const refitRef = useRef<() => void>(() => {});
  const resetRef = useRef<() => void>(() => {});
  const glide = (to: {
    tilt?: number;
    turn?: number;
    zoom?: number;
    x?: number;
    y?: number;
    fit?: { s: number; x: number; y: number };
  }) => {
    tween.current?.cancel();
    const { fit, ...v } = to;
    const f = fitted.current;
    const state = { ...view.current, fs: f.s, fx: f.x, fy: f.y };
    const target = { ...v, ...(fit ? { fs: fit.s, fx: fit.x, fy: fit.y } : {}) };
    const apply = () => {
      const { fs, fx, fy, ...rest } = state;
      Object.assign(view.current, rest);
      fitted.current = { s: fs, x: fx, y: fy };
      paint(current.current ?? 0);
      applyCamera();
    };
    if (props.current.reduced) {
      Object.assign(state, target);
      apply();
      return;
    }
    tween.current = animate(state, {
      ...target,
      duration: roles.duration.slower,
      ease: roles.ease.emphasized,
      onUpdate: apply,
    });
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
      requestPlace();
      return;
    }
    const state = { e: current.current ?? target };
    const anim: JSAnimation = animate(state, {
      e: target,
      duration: roles.duration.slower * 1.6,
      ease: roles.ease.emphasized,
      onUpdate: () => paint(state.e),
      onComplete: () => requestPlace(),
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
  const isolated = isolate ? selected : null;
  const foldKey = collapsed ? [...collapsed].sort().join("|") : "";
  useLayoutEffect(() => {
    const root = stage.current;
    const sceneEl = scene.current;
    if (!root || !sceneEl) return;
    const folds = new Set(foldKey ? foldKey.split("|") : []);
    const saved = new Map<HTMLElement | SVGElement, Record<string, string>>();
    const portals = new Set<Element>();
    let interacted = -1e9;
    let raf = 0;
    let framedFor: string | null | undefined;

    const set = (el: HTMLElement | SVGElement, prop: string, value: string) => {
      let prev = saved.get(el);
      if (!prev) {
        prev = {};
        saved.set(el, prev);
      }
      if (!(prop in prev)) prev[prop] = el.style.getPropertyValue(prop);
      el.style.setProperty(prop, value);
    };
    const unset = (el: HTMLElement | SVGElement, prop: string) => {
      const prev = saved.get(el);
      if (!prev || !(prop in prev)) return;
      if (prev[prop]) el.style.setProperty(prop, prev[prop]);
      else el.style.removeProperty(prop);
      delete prev[prop];
    };
    const frost = (n: HTMLElement | SVGElement, cs: CSSStyleDeclaration) => {
      set(n, "backdrop-filter", "none");
      set(n, "-webkit-backdrop-filter", "none");
      set(n, "background-color", `color-mix(in oklab, ${cs.backgroundColor}, var(--background) 62%)`);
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
      // Measure with the scene flat, face on and unscaled: boxes are then plain rectangles.
      const e = current.current ?? 0;
      if (camera.current) camera.current.style.transform = "none";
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

      const inSet = new Set<Element>(els);
      // An element flattens its children for good when it fades, filters, masks… or when it
      // clips or scrolls away a good part of what it holds (a progress bar's indicator, a long
      // list). A clip or a scroll that hides little or nothing is dropped for the time of the
      // view instead: the content then spills a little, and the view shows it whole.
      const flat = new Map<Element, boolean>();
      const flattens = (n: Element) => {
        let v = flat.get(n);
        if (v === undefined) {
          const cs = getComputedStyle(n);
          v = flattensForGood(cs);
          const scrolls = (o: string) => o === "auto" || o === "scroll";
          const h = n as HTMLElement;
          const far = (cut: number, seen: number) => cut > Math.max(8, seen * 0.3);
          if (!v && (scrolls(cs.overflowX) || scrolls(cs.overflowY))) {
            v =
              far(h.scrollHeight - h.clientHeight, h.clientHeight) || far(h.scrollWidth - h.clientWidth, h.clientWidth);
          } else if (!v && (cs.overflowX !== "visible" || cs.overflowY !== "visible")) {
            const box = n.getBoundingClientRect();
            v = els.some((el) => {
              if (el === n || !n.contains(el)) return false;
              const r = el.getBoundingClientRect();
              return (
                far(Math.max(box.left - r.left, r.right - box.right), box.width) ||
                far(Math.max(box.top - r.top, r.bottom - box.bottom), box.height)
              );
            });
          }
          flat.set(n, v);
        }
        return v;
      };
      const nameOf = (el: HTMLElement | SVGElement) =>
        el.dataset.slot ?? el.getAttribute("role") ?? el.tagName.toLowerCase();

      // First pass: the tree, and how many layers it needs.
      interface Node0 {
        el: HTMLElement | SVGElement;
        name: string;
        parent?: Node0;
        level: number;
        lifted: boolean;
        folded: boolean;
        hot: boolean;
        hotRoot: boolean;
        abs: number;
      }
      const nodes: Node0[] = [];
      const nodeOf = new Map<Element, Node0>();
      for (const el of els) {
        let parent: Node0 | undefined;
        let lifted = true;
        for (let n = el.parentElement; n && n !== root; n = n.parentElement) {
          if (inSet.has(n)) {
            parent = nodeOf.get(n);
            if (parent && !parent.lifted) lifted = false;
            break;
          }
          if (flattens(n)) lifted = false;
        }
        // A part that flattens its own children still lifts; its children then ride on it.
        if (parent && flattens(parent.el)) lifted = false;
        const name = nameOf(el);
        const folded = parent !== undefined && (parent.folded || folds.has(parent.name));
        if (folded) lifted = false;
        const hot = isolated !== null && (name === isolated || parent?.hot === true);
        const node: Node0 = {
          el,
          name,
          parent,
          level: parent ? parent.level + 1 : 0,
          lifted,
          folded,
          hot,
          hotRoot: hot && parent?.hot !== true,
          abs: lifted ? (parent ? parent.abs + 1 : 1) : (parent?.abs ?? 0),
        };
        nodes.push(node);
        nodeOf.set(el, node);
      }
      const top = Math.max(1, ...nodes.map((f) => f.abs));
      // A bigger component is drawn smaller: its stack may be taller in its own pixels.
      const stack = clamp(0.4 * Math.max(root.offsetWidth, root.offsetHeight), 260, 520);
      const gap = Math.min(depth * (stack / 260), Math.max(20, stack / top)) * spread;
      const isolating = isolated !== null && nodes.some((f) => f.hotRoot && f.lifted);

      // Second pass: the height of each layer.
      const list: Found[] = [];
      const foundOf = new Map<Element, Found>();
      const lift = new Map<Found, number>();
      for (const node of nodes) {
        const parent = node.parent ? foundOf.get(node.parent.el) : undefined;
        const dz = !node.lifted ? 0 : !isolating ? gap : node.hotRoot ? 2 * gap : node.hot ? gap : 0;
        const f: Found = {
          el: node.el,
          name: node.name,
          level: node.level,
          abs: node.abs,
          lifted: node.lifted,
          portal: false,
          folded: node.folded,
          hot: node.hot,
          z: (parent?.z ?? 0) + dz,
          parent,
          branch: false,
        };
        if (parent) parent.branch = true;
        if (node.lifted) lift.set(f, dz);
        list.push(f);
        foundOf.set(node.el, f);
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
          list.push({
            el,
            name: el.dataset.slot ?? "",
            level,
            abs: 0,
            lifted: false,
            portal: true,
            folded: false,
            hot: false,
            z: 0,
            branch: false,
          });
        }
      }

      // Positions first (reads), then the styles (writes).
      const first = new Map<string, { f: Found; r: DOMRect }>();
      const counts = new Map<string, number>();
      for (const f of list) {
        counts.set(f.name, (counts.get(f.name) ?? 0) + 1);
        if (first.has(f.name)) continue;
        first.set(f.name, { f, r: f.el.getBoundingClientRect() });
      }
      const translate = new Map<Found, string>();
      for (const [f, dz] of lift) {
        const t = getComputedStyle(f.el).translate;
        const [x = "0px", y = "0px"] = t && t !== "none" ? t.split(" ") : [];
        translate.set(f, `${x} ${y} calc(var(--e) * ${dz.toFixed(2)}px)`);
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
          if (cs.overflowX !== "visible" || cs.overflowY !== "visible") set(n, "overflow", "visible");
          if (cs.isolation === "isolate") set(n, "isolation", "auto");
          if (cs.backdropFilter && cs.backdropFilter !== "none") frost(n, cs);
        }
      }
      // A backdrop blur cannot reach across layers (what it would blur sits on another plane),
      // and on a part's ancestor it would flatten the stack: a thicker tint stands in for it.
      if (translate.size > 0) {
        for (const n of root.querySelectorAll(FROSTED)) {
          if (!isBox(n) || saved.get(n)?.["backdrop-filter"] !== undefined) continue;
          const cs = getComputedStyle(n);
          if (cs.backdropFilter && cs.backdropFilter !== "none") frost(n, cs);
        }
      }
      found.current = list;
      byEl.current = new Map(list.filter((f) => !f.portal).map((f) => [f.el, f]));
      outline();

      const parts: ExplodedPart[] = [...first.values()].map(({ f, r }, i) => ({
        name: f.name,
        n: i + 1,
        level: f.level,
        count: counts.get(f.name) ?? 1,
        portal: f.portal,
        parent: f.parent?.name ?? null,
        facts: factsOf(f.el, f.lifted, r, scale),
      }));
      const spotList: Spot[] = [];
      for (const [i, { f, r }] of [...first.values()].entries()) {
        if (f.portal || f.folded || (isolating && !f.hot)) continue;
        const x = (r.left - rootRect.left) / scale;
        const y = (r.top - rootRect.top) / scale;
        const w = r.width / scale;
        const h = r.height / scale;
        spotList.push({
          name: f.name,
          n: i + 1,
          level: f.level,
          z: f.z,
          at: [
            [x, y],
            [x + w, y],
            [x, y + h],
            [x + w, y + h],
            [x + w / 2, y],
            [x, y + h / 2],
          ],
        });
      }
      setSpots(spotList);
      setVeil(isolating ? gap : null);
      frame("scan");
      paint(e);
      onPartsRef.current?.(parts, { source, single });
    };

    // The camera is fitted to what is drawn: the ground and every lifted layer, fully apart, measured.
    const measure = (els: readonly Element[]) => {
      let l = Infinity;
      let t = Infinity;
      let r = -Infinity;
      let b = -Infinity;
      for (const el of els) {
        const x = el.getBoundingClientRect();
        if (!x.width && !x.height) continue;
        l = Math.min(l, x.left);
        t = Math.min(t, x.top);
        r = Math.max(r, x.right);
        b = Math.max(b, x.bottom);
      }
      return Number.isFinite(l) ? { l, t, r, b } : null;
    };
    /**
     * `scan`: the component changed: fit at once, glide only to a new isolated part.
     * `refit`: the angle changed: glide the framing so the whole stack stays in view.
     * `reset`: back to the starting angle, framed.
     */
    const frame = (mode: "scan" | "refit" | "reset") => {
      const c = camera.current;
      const g = ground.current;
      if (!c || !g) return;
      const e = current.current ?? 0;
      const angles = { tilt: view.current.tilt, turn: view.current.turn };
      if (mode === "reset") Object.assign(view.current, { tilt: TILT, turn: TURN });
      c.style.transform = "none";
      paint(1);
      const sceneRect = sceneEl.getBoundingClientRect();
      const cr = c.getBoundingClientRect();
      const cx = cr.left + cr.width / 2;
      const cy = cr.top + cr.height / 2;
      const lifted = found.current.filter((f) => f.lifted && !f.portal).map((f) => f.el);
      const all = measure([g, ...lifted]);
      let fit = fitted.current;
      if (all) {
        const pad = sceneRect.width < 520 ? 24 : 56;
        const s = clamp(
          Math.min((sceneRect.width - pad) / (all.r - all.l), (sceneRect.height - pad) / (all.b - all.t)),
          0.15,
          1.8,
        );
        fit = {
          s,
          x: -s * ((all.l + all.r) / 2 - cx) + (sceneRect.left + sceneRect.width / 2 - cx),
          y: -s * ((all.t + all.b) / 2 - cy) + (sceneRect.top + sceneRect.height / 2 - cy),
        };
      }
      const key = isolated;
      let to: { zoom: number; x: number; y: number } | null = null;
      if (mode !== "scan" || key !== framedFor) {
        // Even a part that cannot leave its parent (it scrolls) is framed.
        const hot = key !== null ? measure(found.current.filter((f) => f.hot && !f.portal).map((f) => f.el)) : null;
        if (hot) {
          // Frame the isolated subtree: centre it and zoom until it fills most of the view.
          const w = (hot.r - hot.l) * fit.s;
          const h = (hot.b - hot.t) * fit.s;
          const zoom = clamp(Math.min((sceneRect.width * 0.8) / w, (sceneRect.height * 0.72) / h), 1, MAX_ZOOM);
          to = {
            zoom,
            x: -zoom * (fit.x + fit.s * ((hot.l + hot.r) / 2 - cx)),
            y: -zoom * (fit.y + fit.s * ((hot.t + hot.b) / 2 - cy)),
          };
        } else if (mode !== "refit") to = { zoom: 1, x: 0, y: 0 };
      }
      Object.assign(view.current, angles);
      paint(e);
      const first = framedFor === undefined;
      framedFor = key;
      if (mode === "scan") {
        fitted.current = fit;
        if (to && first) Object.assign(view.current, to);
        else if (to) glide(to);
        applyCamera();
      } else {
        applyCamera();
        glide({ ...to, ...(mode === "reset" ? { tilt: TILT, turn: TURN } : {}), fit });
      }
    };
    refitRef.current = () => frame("refit");
    resetRef.current = () => frame("reset");

    const outline = () => {
      const { active: on, selected: sel } = hotRef.current;
      const focus = on ?? sel;
      const lit = new Set<Found>();
      if (focus !== null) {
        for (const f of found.current) {
          if (f.name !== focus) continue;
          for (let p: Found | undefined = f; p; p = p.parent) lit.add(p);
        }
      }
      const inLit = (f: Found) => {
        for (let p: Found | undefined = f; p; p = p.parent) if (p.name === focus) return true;
        return false;
      };
      for (const f of found.current) {
        const hot = focus !== null && f.name === focus;
        // Only leaves fade: opacity on a part with lifted children would flatten them.
        const dim = sel !== null && !f.branch && !f.portal && !lit.has(f) && !inLit(f);
        if (dim) set(f.el, "opacity", "0.28");
        else unset(f.el, "opacity");
        if (f.portal && !hot) {
          // A portal's parts are outlined only while pointed at.
          unset(f.el, "outline");
          unset(f.el, "outline-offset");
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
      requestPlace();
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
      byEl.current = new Map();
    };
  }, [depth, spread, isolated, foldKey]);

  // ── the highlighted and the selected part ──
  useEffect(() => {
    hotRef.current = { active, selected };
    outlineRef.current();
  }, [active, selected]);

  // ── callouts: flat labels over the scene, pinned to anchors that ride the layers ──
  // Each label takes the first corner of its part that is free and in frame (the one it had
  // before, first, so labels do not jump while the scene moves), or hides: the list has it.
  placeRef.current = () => {
    const sc = scene.current;
    const ov = overlay.current;
    const ly = layer.current;
    if (!sc || !ov || !ly) return;
    const base = sc.getBoundingClientRect();
    const focus = hotRef.current.active ?? hotRef.current.selected;
    const pts = new Map<string, { x: number; y: number }[]>();
    for (const a of ly.querySelectorAll<HTMLElement>("[data-anchor]")) {
      const r = a.getBoundingClientRect();
      const name = a.dataset.anchor ?? "";
      const list = pts.get(name) ?? [];
      list.push({ x: r.left - base.left, y: r.top - base.top });
      pts.set(name, list);
    }
    const spotOf = new Map(spots.map((x) => [x.name, x]));
    const tags = [...ov.querySelectorAll<HTMLElement>("[data-callout]")]
      .map((el) => {
        const name = el.dataset.callout ?? "";
        return { el, name, w: el.offsetWidth, h: el.offsetHeight, s: spotOf.get(name) };
      })
      .sort((a, b) => {
        const ha = a.name === focus ? 0 : 1;
        const hb = b.name === focus ? 0 : 1;
        return ha - hb || (a.s?.level ?? 0) - (b.s?.level ?? 0) || (a.s?.n ?? 0) - (b.s?.n ?? 0);
      });
    const placed: { l: number; t: number; r: number; b: number }[] = [];
    const writes: [HTMLElement, { x: number; y: number } | undefined][] = [];
    for (const { el, name, w, h } of tags) {
      const cands = pts.get(name) ?? [];
      const prev = chosen.current.get(name);
      const order = cands.map((_, i) => i);
      if (prev !== undefined && prev < cands.length) order.unshift(...order.splice(prev, 1));
      let pick = -1;
      for (const i of order) {
        const p = cands[i];
        if (!p) continue;
        const r = { l: p.x - w / 2 - 2, t: p.y - h / 2 - 2, r: p.x + w / 2 + 2, b: p.y + h / 2 + 2 };
        if (r.l < 0 || r.t < 0 || r.r > base.width || r.b > base.height) continue;
        if (placed.some((q) => r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t)) continue;
        placed.push(r);
        pick = i;
        break;
      }
      if (pick < 0 && name === focus && cands.length > 0) pick = 0;
      if (pick >= 0) chosen.current.set(name, pick);
      writes.push([el, cands[pick]]);
    }
    for (const [el, p] of writes) {
      if (p) {
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
        el.style.visibility = "";
      } else el.style.visibility = "hidden";
    }
  };
  // The labels are placed again when the parts change.
  useLayoutEffect(() => {
    placeRef.current();
  }, [spots]);

  // ── the camera: drag, pinch, wheel, keys and the controls ──
  const nudge = (fn: (v: typeof view.current) => void) => {
    tween.current?.cancel();
    fn(view.current);
    const v = view.current;
    v.tilt = clamp(v.tilt, 0, 85);
    v.zoom = clamp(v.zoom, MIN_ZOOM, MAX_ZOOM);
    paint(current.current ?? 0);
    applyCamera();
  };
  useImperativeHandle(
    controlsRef,
    () => ({
      rotate: (dt, dr) => {
        nudge((v) => {
          v.tilt += dt;
          v.turn += dr;
        });
        refitRef.current();
      },
      zoom: (k) => {
        nudge((v) => {
          v.zoom *= k;
          v.x *= k;
          v.y *= k;
        });
        requestPlace();
      },
      pan: (dx, dy) =>
        nudge((v) => {
          v.x += dx;
          v.y += dy;
        }),
      reset: () => resetRef.current(),
    }),
    [],
  );

  useEffect(() => {
    const el = scene.current;
    const st = stage.current;
    if (!orbit || !el || !st) return;
    const points = new Map<number, { x: number; y: number }>();
    let mode: "press" | "turn" | "pan" | "pinch" | null = null;
    let start = { x: 0, y: 0 };
    let prev = { x: 0, y: 0 };
    let span = 0;
    let panning = false;
    let pressed: Element | null = null;
    let swallowClick = false;
    let hoverRaf = 0;

    const partAt = (t: EventTarget | null) => {
      for (let n = t instanceof Element ? t : null; n && n !== el; n = n.parentElement) {
        const f = byEl.current.get(n);
        if (f) return f.name;
      }
      return null;
    };
    const centroid = () => {
      const ps = [...points.values()];
      return { x: ps.reduce((a, p) => a + p.x, 0) / ps.length, y: ps.reduce((a, p) => a + p.y, 0) / ps.length };
    };
    const spanOf = () => {
      const [a, b] = [...points.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const dragging = (on: boolean) => {
      if (on) el.dataset.dragging = "";
      else delete el.dataset.dragging;
    };

    const down = (ev: PointerEvent) => {
      if (ev.target instanceof Element && ev.target.closest("[data-callout]")) return;
      const inStage = st.contains(ev.target as Node);
      if (inStage && !props.current.inspect) return;
      if (ev.pointerType === "mouse" && ev.button !== 0 && ev.button !== 1) return;
      if (inStage) {
        // Inspecting: the component does not see the press.
        ev.stopPropagation();
        ev.preventDefault();
      }
      el.focus({ preventScroll: true });
      points.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (points.size === 2) {
        mode = "pinch";
        span = spanOf();
        prev = centroid();
        dragging(true);
      } else if (points.size === 1) {
        mode = "press";
        start = prev = { x: ev.clientX, y: ev.clientY };
        panning = ev.shiftKey || ev.button === 1 || ev.altKey;
        pressed = ev.target as Element;
      }
      // Capture: the window hears the release before anything can stop it.
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", up, true);
      window.addEventListener("pointercancel", up, true);
    };
    const move = (ev: PointerEvent) => {
      if (!points.has(ev.pointerId)) return;
      points.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (mode === "press") {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < SLOP) return;
        mode = panning ? "pan" : "turn";
        dragging(true);
        try {
          el.setPointerCapture(ev.pointerId);
        } catch {}
      }
      if (mode === "turn") {
        const dx = ev.clientX - prev.x;
        const dy = ev.clientY - prev.y;
        nudge((v) => {
          v.turn += dx * 0.35;
          v.tilt -= dy * 0.3;
        });
        prev = { x: ev.clientX, y: ev.clientY };
      } else if (mode === "pan") {
        const dx = ev.clientX - prev.x;
        const dy = ev.clientY - prev.y;
        nudge((v) => {
          v.x += dx;
          v.y += dy;
        });
        prev = { x: ev.clientX, y: ev.clientY };
      } else if (mode === "pinch") {
        const c = centroid();
        const s = spanOf();
        const k = span > 0 && s > 0 ? s / span : 1;
        nudge((v) => {
          v.x += c.x - prev.x;
          v.y += c.y - prev.y;
          v.zoom *= k;
          v.x *= k;
          v.y *= k;
        });
        span = s;
        prev = c;
      }
    };
    const up = (ev: PointerEvent) => {
      if (!points.delete(ev.pointerId)) return;
      if (mode === "press" && ev.type === "pointerup") {
        const name = st.contains(pressed) ? partAt(pressed) : null;
        props.current.onSelect?.(name);
      }
      if (mode === "turn" || mode === "pan" || mode === "pinch") swallowClick = true;
      if (points.size === 1 && mode === "pinch") {
        // One finger lifted: carry on turning with the other.
        mode = "turn";
        prev = centroid();
        return;
      }
      if (points.size > 0) return;
      // A new angle can push the stack out of the frame: the framing follows it.
      if (mode === "turn") refitRef.current();
      mode = null;
      dragging(false);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
    // Inspecting: clicks and presses never reach the component; a drag never ends in a click.
    const swallow = (ev: Event) => {
      const inStage = st.contains(ev.target as Node);
      if ((inStage && props.current.inspect) || (ev.type === "click" && swallowClick)) {
        ev.stopPropagation();
        ev.preventDefault();
      }
      if (ev.type === "click") swallowClick = false;
    };
    const hover = (ev: PointerEvent) => {
      if (!props.current.inspect || mode !== null || hoverRaf) return;
      const t = ev.target;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        const name = st.contains(t as Node) ? partAt(t) : null;
        if (name !== hotRef.current.active) props.current.onActiveChange?.(name);
      });
    };
    const leave = () => {
      if (props.current.inspect && hotRef.current.active !== null) props.current.onActiveChange?.(null);
    };
    const wheel = (ev: WheelEvent) => {
      // A plain wheel scrolls the page; a pinch (ctrl) or ⌘-wheel zooms around the pointer.
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const k = Math.exp(-clamp(ev.deltaY, -60, 60) * 0.006);
      const r = el.getBoundingClientRect();
      const px = ev.clientX - (r.left + r.width / 2);
      const py = ev.clientY - (r.top + r.height / 2);
      nudge((v) => {
        const z = clamp(v.zoom * k, MIN_ZOOM, MAX_ZOOM) / v.zoom;
        v.x = px - (px - v.x) * z;
        v.y = py - (py - v.y) * z;
        v.zoom *= z;
      });
    };
    const key = (ev: KeyboardEvent) => {
      if (ev.target !== el) return;
      const step = ev.shiftKey ? 40 : 10;
      const k = ev.key;
      const arrow: Record<string, readonly [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      const d = arrow[k];
      if (k === "Escape") props.current.onSelect?.(null);
      else if (d && ev.altKey)
        nudge((v) => {
          v.x -= d[0] * step;
          v.y -= d[1] * step;
        });
      else if (d) {
        nudge((v) => {
          v.turn += d[0] * step;
          v.tilt += d[1] * step;
        });
        refitRef.current();
      } else if (k === "+" || k === "=" || k === "-" || k === "_") {
        const z = k === "+" || k === "=" ? 1.2 : 1 / 1.2;
        nudge((v) => {
          v.zoom *= z;
          v.x *= z;
          v.y *= z;
        });
      } else if (k === "0") resetRef.current();
      else return;
      ev.preventDefault();
    };

    el.addEventListener("pointerdown", down, true);
    el.addEventListener("pointermove", hover);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("keydown", key);
    const swallowed = ["click", "dblclick", "mousedown", "mouseup", "pointerup", "contextmenu"] as const;
    for (const t of swallowed) el.addEventListener(t, swallow, true);
    return () => {
      cancelAnimationFrame(hoverRaf);
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("pointermove", hover);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("keydown", key);
      for (const t of swallowed) el.removeEventListener(t, swallow, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, [orbit]);

  const focus = active ?? selected;
  return (
    <div
      ref={scene}
      data-slot="exploded-view"
      data-inspect={orbit && inspect ? "" : undefined}
      {...(orbit && ORBIT_A11Y)}
      className={cn(
        "relative flex items-center justify-center",
        orbit &&
          "cursor-grab touch-pan-y outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset data-[dragging]:cursor-grabbing",
        className,
      )}
      style={{ "--e": "1", "--rx": "50deg", "--rz": "-32deg" } as CSSProperties}
      onPointerEnter={trigger === "hover" ? () => setHovered(true) : undefined}
      onPointerLeave={trigger === "hover" ? () => setHovered(false) : undefined}
      onFocus={trigger === "hover" ? () => setHovered(true) : undefined}
      onBlur={trigger === "hover" ? () => setHovered(false) : undefined}
    >
      <div
        ref={camera}
        data-slot="exploded-view-camera"
        className="relative origin-center"
        style={{ perspective: 1700 }}
      >
        <div
          ref={tilt}
          className="relative [transform-style:preserve-3d]"
          style={{ transform: "rotateX(var(--rx)) rotateZ(var(--rz))" }}
        >
          <div
            ref={ground}
            aria-hidden
            data-slot="exploded-view-ground"
            className="pointer-events-none absolute -inset-3 border border-dashed border-line-strong"
            style={{ opacity: "var(--e)" }}
          />
          {veil !== null && (
            <div
              aria-hidden
              data-slot="exploded-view-veil"
              className="pointer-events-none absolute -inset-3 border border-line"
              style={{
                transform: `translateZ(calc(var(--e) * ${veil.toFixed(2)}px))`,
                background: "color-mix(in oklab, var(--background) 74%, transparent)",
              }}
            />
          )}
          <div
            ref={stage}
            data-slot="exploded-view-stage"
            className={cn(
              "relative [transform-style:preserve-3d]",
              orbit && inspect && "[&_*]:cursor-pointer!",
              stageClassName,
            )}
          >
            {children}
          </div>
          <div ref={layer} aria-hidden className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
            {spots.flatMap((s) =>
              s.at.map(([x, y], i) => (
                <i
                  key={`${s.name}:${i}`}
                  data-anchor={s.name}
                  className="absolute size-px"
                  style={{ left: x, top: y, transform: `translateZ(calc(var(--e) * ${s.z.toFixed(2)}px + 2px))` }}
                />
              )),
            )}
          </div>
        </div>
      </div>
      <div
        ref={overlay}
        aria-hidden
        data-slot="exploded-view-labels"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ opacity: "calc(var(--e) * 1.6)" }}
      >
        {spots.map((s) => {
          const hot = focus === s.name;
          return (
            <span
              key={s.name}
              data-callout={s.name}
              data-slot="exploded-view-callout"
              onPointerEnter={() => onActiveChange?.(s.name)}
              onPointerLeave={() => onActiveChange?.(null)}
              onPointerDown={(ev) => {
                if (!onSelect) return;
                ev.stopPropagation();
                onSelect(selected === s.name ? null : s.name);
              }}
              className={cn(
                "pointer-events-auto absolute top-0 left-0 flex h-6 min-w-6 items-center justify-center gap-1.5 rounded-full border px-1.5 font-mono text-[11px] font-medium whitespace-nowrap tabular-nums shadow-sm transition-colors",
                onSelect && "cursor-pointer",
                hot
                  ? "z-10 border-primary bg-primary text-primary-foreground"
                  : "border-line-strong bg-background text-foreground",
              )}
            >
              {s.n}
              {hot && <span className="pr-0.5">{s.name}</span>}
            </span>
          );
        })}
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
