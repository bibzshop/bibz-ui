/**
 * The engine runtime: what CSS alone cannot do. Mounted once by
 * `ThemeProvider` (or by hand with `mountEngine(document)`), it
 *
 *   - injects the SVG filters (the liquid refraction, the goo that merges drops),
 *   - feeds the pointer to the surfaces (`--mx`/`--my` on the hovered surface,
 *     `--pointer-x`/`--pointer-y` on <html>) for liquid and glow, and listens to it
 *     for those only,
 *   - plays the material's reveal when an overlay opens or closes: it watches
 *     every `*-content` part that animates on `data-state`, finds the trigger
 *     it came from, and grows it out of that trigger (a drop, pixels, ink…).
 *     The closing reveal runs while a CSS hold animation keeps the part
 *     mounted, so Radix, Base UI and UI SDK all wait for it.
 *   - plays the entrance cascade of every `[data-enter]` container when it
 *     mounts or its `data-enter` value changes: its items (the first level
 *     that holds several elements) arrive one after another, in the pose of
 *     the animation preset (`data-entering` + `--enter-i`, see engine.css).
 *
 * A theme with no animation, no reveal and no liquid glass costs nothing: the page is not
 * observed and the pointer is not followed.
 *
 * Nothing here is required: without it, overlays fall back on the animation
 * preset and liquid surfaces on a plain blur.
 */
import { type MaterialParams, materialParams, type RevealId } from "./material";

export interface EngineRuntime {
  /** Reconfigure after a theme change. */
  update(material: { readonly id: string; readonly params: MaterialParams }, reveal: RevealId): void;
  destroy(): void;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const OVERLAY =
  '[data-slot$="-content"][class*="animate-in"]:not([data-slot="sheet-content"]):not([data-slot="drawer-content"])';
const OPEN_STATES = new Set(["open", "delayed-open", "instant-open"]);
const SURFACE =
  ".surface-raised, .surface-card, .surface-overlay, .surface-floating, .surface-base, [data-slot='button']";

/**
 * The glass bezel of each liquid variant, after Apple's Liquid Glass: the
 * middle of a pane is clear, light bends only in a band along the edge.
 * `[bezel width (px), refraction strength, profile]`; the profile is the
 * displacement at 0, 15, 40 and 75 % of the bezel (255 = full pull inward),
 * a convex squircle for organic, a sharper lip for crystal.
 */
const BEZELS: Record<string, readonly [number, number, readonly number[]]> = {
  organic: [24, 1, [255, 236, 196, 152]],
  crystal: [16, 1.3, [255, 250, 230, 170]],
  mercury: [28, 0.75, [255, 228, 182, 146]],
};

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ms(value: string, fallback: number): number {
  const v = value.trim();
  if (!v) return fallback;
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  return v.endsWith("ms") ? n : v.endsWith("s") ? n * 1000 : n;
}

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Hands the mask back to the stylesheet (the pixel material cuts its corners with one). */
const clearMask = (el: HTMLElement) => {
  el.style.maskImage = "";
  el.style.maskSize = "";
  el.style.maskRepeat = "";
};

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

export function mountEngine(doc: Document = document): EngineRuntime {
  const root = doc.documentElement;
  const win = doc.defaultView ?? window;
  let reveal: RevealId = "none";
  let materialId = "solid";
  let params: Record<string, number | string> = {};

  // ── SVG filters ────────────────────────────────────────────────────────
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  svg.innerHTML = `<defs>
<filter id="bibz-goo"><feGaussianBlur data-k="goo" in="SourceGraphic" stdDeviation="10" result="blur"/>
<feColorMatrix in="blur" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 19 -9"/></filter>
</defs>`;
  doc.body.append(svg);
  const node = (k: string) => svg.querySelector(`[data-k="${k}"]`) as SVGElement;

  const goo = doc.createElement("div");
  goo.setAttribute("aria-hidden", "true");
  goo.dataset.slot = "engine-goo";
  // A full-viewport filtered layer costs a surface even when empty: shown only while a drop plays.
  goo.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:49;filter:url(#bibz-goo);opacity:0.82;display:none";
  doc.body.append(goo);
  root.setAttribute("data-engine", "");

  // ── liquid lenses ──────────────────────────────────────────────────────
  // `backdrop-filter` does not size a filter to its element, so each overlay
  // size gets its own: a displacement map drawn as two gradients (R across,
  // G down, 128 = still), read three times at slightly different strengths
  // for the prism split. Few sizes are open at once; the oldest is dropped.
  const MAX_LENSES = 32;
  const lenses = new Map<string, SVGFilterElement>();
  /** `band` is the lens's real bezel: a small part bends light less, in proportion. */
  const lensScales = (band: number): [number, number, number] => {
    const [bezel, k] = BEZELS[String(params.variant)] ?? BEZELS.organic ?? [24, 1, []];
    const scale = Number(params.liquidity ?? 60) * 0.7 * k * (band / bezel);
    const spread = (Number(params.chroma ?? 45) / 100) * 14 * (band / bezel);
    return [Math.max(0, scale - spread), scale, scale + spread];
  };

  const bandOf = (w: number, h: number) =>
    Math.min((BEZELS[String(params.variant)] ?? BEZELS.organic ?? [24])[0], w / 3, h / 3);

  function lensMap(w: number, h: number): string {
    const [, , profile] = BEZELS[String(params.variant)] ?? BEZELS.organic ?? [24, 1, [255]];
    const band = bandOf(w, h);
    const stops = (len: number, channel: (v: number) => string) => {
      const at = (px: number) => (px / len).toFixed(4);
      const near = [0, 0.15, 0.4, 0.75].map((t, i) => [at(t * band), profile[i] ?? 128] as const);
      const far = [...near].reverse().map(([o, v]) => [(1 - Number(o)).toFixed(4), 256 - v] as const);
      const all: (readonly [string, number])[] = [...near, [at(band), 128], [(1 - band / len).toFixed(4), 128], ...far];
      return all.map(([o, v]) => `<stop offset='${o}' stop-color='${channel(Math.min(255, v))}'/>`).join("");
    };
    const map = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><defs><linearGradient id='x'>${stops(w, (v) => `rgb(${v},0,0)`)}</linearGradient><linearGradient id='y' x2='0' y2='1'>${stops(h, (v) => `rgb(0,${v},0)`)}</linearGradient></defs><rect width='100%' height='100%' fill='url(#x)'/><rect width='100%' height='100%' fill='url(#y)' style='mix-blend-mode:screen'/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(map)}`;
  }

  // Only Chromium runs an SVG filter in `backdrop-filter`, and `CSS.supports` cannot tell:
  // Safari and Firefox accept the value and paint nothing. There the pane keeps its plain blur.
  const refracts = /Chrom(e|ium)\//.test(win.navigator.userAgent);

  function lens(el: HTMLElement) {
    if (!refracts) return;
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const key = `${params.variant}-${w}x${h}`;
    let filter = lenses.get(key);
    if (!filter) {
      filter = doc.createElementNS(SVG_NS, "filter") as SVGFilterElement;
      filter.id = `bibz-lens-${lenses.size}-${Date.now().toString(36)}`;
      const band = bandOf(w, h);
      filter.dataset.band = String(band);
      const [r, g, b] = lensScales(band);
      const pass = (k: string, scale: number, keep: string) =>
        `<feDisplacementMap data-k="${k}" in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d${k}"/><feColorMatrix in="d${k}" values="${keep}" result="${k}"/>`;
      filter.setAttribute("x", "0");
      filter.setAttribute("y", "0");
      filter.setAttribute("width", String(w));
      filter.setAttribute("height", String(h));
      filter.setAttribute("filterUnits", "userSpaceOnUse");
      filter.setAttribute("color-interpolation-filters", "sRGB");
      filter.innerHTML = `<feImage href="${lensMap(w, h)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>${pass("r", r, "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0")}${pass("g", g, "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0")}${pass("b", b, "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0")}<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>`;
      svg.firstElementChild?.append(filter);
      lenses.set(key, filter);
      if (lenses.size > MAX_LENSES) {
        const [oldest, f] = lenses.entries().next().value ?? [];
        if (oldest) lenses.delete(oldest);
        f?.remove();
      }
    }
    el.style.setProperty("--mat-lens", `url(#${filter.id})`);
    el.setAttribute("data-lens", "");
  }

  /** Quiet buttons are lenses as well: the first few on the page, the others keep a plain blur. */
  function lensButtons(scope: ParentNode) {
    if (materialId !== "liquid" || !refracts) return;
    const found = scope.querySelectorAll<HTMLElement>(
      `:is([data-slot="button"], [data-slot$="-trigger"]):is([data-variant="outline"], [data-variant="secondary"], [data-variant="elevated"], [data-variant="soft"]):not([data-lens], [data-slot="select-trigger"])`,
    );
    for (const el of [...found].slice(0, MAX_LENSES / 2)) lens(el);
  }

  function tuneLiquid() {
    for (const f of lenses.values()) {
      const scales = lensScales(Number(f.dataset.band));
      ["r", "g", "b"].forEach((k, i) => {
        f.querySelector(`[data-k="${k}"]`)?.setAttribute("scale", String(scales[i]));
      });
    }
    node("goo").setAttribute("stdDeviation", String(6 + Number(params.liquidity ?? 60) / 12));
  }

  // ── pointer ────────────────────────────────────────────────────────────
  let frame = 0;
  let last: PointerEvent | null = null;
  // `--pointer-x/y` live on <html> and inherit everywhere: writing them restyles the
  // whole page, so only the glow shader (the one reader) pays for them.
  const wantsPointer = () =>
    root.style.getPropertyValue("--atmosphere-over").includes("--pointer-x") ||
    root.style.getPropertyValue("--atmosphere-under").includes("--pointer-x");
  let glow = false;
  const onMove = (e: PointerEvent) => {
    last = e;
    if (frame) return;
    frame = win.requestAnimationFrame(() => {
      frame = 0;
      if (!last) return;
      const { clientX, clientY } = last;
      const surface =
        materialId === "liquid" ? ((last.target as Element | null)?.closest?.(SURFACE) as HTMLElement | null) : null;
      // Read the box before any write, so the frame holds one layout, not two.
      const r = surface?.getBoundingClientRect();
      if (glow) {
        root.style.setProperty("--pointer-x", `${clientX}px`);
        root.style.setProperty("--pointer-y", `${clientY}px`);
      }
      if (!surface || !r || materialId !== "liquid") return;
      surface.style.setProperty("--mx", `${(((clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      surface.style.setProperty("--my", `${(((clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    });
  };

  // The trigger an overlay grows from: the last pressed control, else the focused one.
  let pressed: Element | null = null;
  const onDown = (e: Event) => {
    pressed =
      (e.target as Element | null)?.closest?.("button, [role='button'], [role='combobox'], a, [data-slot]") ?? null;
  };

  function triggerOf(el: HTMLElement): Element | null {
    const byId = el.id ? doc.querySelector(`[aria-controls="${CSS.escape(el.id)}"]`) : null;
    if (byId) return byId;
    if (pressed?.isConnected) return pressed;
    const active = doc.activeElement;
    return active && active !== doc.body && !el.contains(active) ? active : null;
  }

  const reduced = () =>
    root.getAttribute("data-motion") === "reduced" || win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // ── reveals ────────────────────────────────────────────────────────────
  interface Play {
    readonly el: HTMLElement;
    readonly from: Rect;
    readonly to: Rect;
    readonly open: boolean;
    readonly duration: number;
    readonly ease: string;
  }

  /** How long each reveal takes to close, in base durations: the hold keeps the part mounted that long. */
  const CLOSING: Record<Exclude<RevealId, "none">, number> = {
    drop: 0.9,
    pixel: 0.7,
    ink: 0.8,
    inflate: 0.75,
    print: 1.6,
  };

  const origin = (p: Play) => `${p.from.x + p.from.w / 2 - p.to.x}px ${p.from.y + p.from.h / 2 - p.to.y}px`;
  const dir = (p: Play): PlaybackDirection => (p.open ? "normal" : "reverse");

  const PLAYERS: Record<Exclude<RevealId, "none">, (p: Play) => Promise<unknown>> = {
    drop(p) {
      const { from: o, to: t } = p;
      // The goo filter thresholds alpha: the drop needs the opaque role colour, not the translucent fill.
      const cs = getComputedStyle(p.el);
      const base = cs.getPropertyValue("--surface-overlay").trim() || cs.backgroundColor;
      const fill = `color-mix(in oklab, ${base} 86%, white)`;
      const radius = Number.parseFloat(cs.borderTopLeftRadius) || 16;
      const box = (x: number, y: number, w: number, h: number, br: number) => ({
        left: `${x}px`,
        top: `${y}px`,
        width: `${w}px`,
        height: `${h}px`,
        borderRadius: `${br}px`,
      });
      const add = () => {
        goo.style.display = "";
        const b = doc.createElement("i");
        b.style.cssText = `position:absolute;display:block;background:${fill}`;
        goo.append(b);
        return b;
      };
      // Where the drop leaves the trigger and meets the panel: the panel's edge facing the trigger.
      const ocx = o.x + o.w / 2;
      const ocy = o.y + o.h / 2;
      const mx = Math.min(t.x + t.w - 24, Math.max(t.x + 24, ocx));
      const my = ocy < t.y ? t.y + 18 : ocy > t.y + t.h ? t.y + t.h - 18 : t.y + t.h / 2;
      const bead = Math.max(28, Math.min(48, o.h * 1.2));
      // It wells up from the trigger's edge facing the panel, so the label stays readable.
      const lip = Math.min(o.h * 0.5, 14);
      const edge = my > ocy ? o.y + o.h - lip : o.y;
      const trigger = box(o.x + o.w * 0.2, edge, o.w * 0.6, lip, lip / 2);
      const panel = box(t.x, t.y, t.w, t.h, Math.min(radius, t.h / 2));
      const swell = 0.025;
      const total = p.open ? p.duration * 1.25 : p.duration * 0.9;
      const opts = { duration: total, direction: dir(p), fill: "both" as const };
      // The drop: pulled out of the trigger as a bead, then spread into the panel with a slight swell.
      const drop = add().animate(
        [
          { ...trigger, opacity: 1, easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
          {
            ...box(mx - bead / 2, my - bead / 2, bead, bead, bead / 2),
            opacity: 1,
            offset: 0.22,
            easing: "cubic-bezier(0.2, 0.9, 0.3, 1.1)",
          },
          {
            ...box(t.x - t.w * swell, t.y - t.h * swell, t.w * (1 + 2 * swell), t.h * (1 + 2 * swell), radius + 6),
            opacity: 1,
            offset: 0.62,
          },
          { ...panel, opacity: 0.9, offset: 0.8 },
          { ...panel, opacity: 0 },
        ],
        opts,
      );
      // The neck: what stays in the trigger, drawn after the bead until the goo snaps it.
      const n = lip * 1.4;
      const nx = Math.min(o.x + o.w - n, Math.max(o.x, mx - n / 2));
      const ny = my > ocy ? o.y + o.h - n / 2 : o.y - n / 2;
      const neck = add().animate(
        [
          { ...trigger, opacity: 1 },
          { ...box(nx, ny, n, n, n / 2), opacity: 1, offset: 0.22 },
          { ...box(nx + n / 4, ny + n / 4, n / 2, n / 2, n / 4), opacity: 0, offset: 0.4 },
          { ...box(nx + n / 4, ny + n / 4, n / 2, n / 2, n / 4), opacity: 0 },
        ],
        { ...opts, easing: "ease-in" },
      );
      const transformOrigin = origin(p);
      const panelIn = p.el.animate(
        [
          { opacity: 0, transform: "scale(0.98)", transformOrigin },
          { opacity: 0, transform: "scale(0.98)", transformOrigin, offset: 0.5 },
          { opacity: 1, transform: "scale(1.012)", transformOrigin, offset: 0.72 },
          { opacity: 1, transform: "none", transformOrigin },
        ],
        { ...opts, easing: "ease-out" },
      );
      return Promise.all([drop, neck, panelIn].map((a) => a.finished)).finally(() => {
        for (const b of [...goo.children]) if (!b.getAnimations().some((a) => a.playState === "running")) b.remove();
        if (!goo.firstChild) goo.style.display = "none";
      });
    },

    pixel(p) {
      return new Promise<void>((resolve) => {
        const cell = ms(getComputedStyle(p.el).getPropertyValue("--mat-cell"), Number(params.cell ?? 12));
        const { w, h } = { w: p.el.offsetWidth, h: p.el.offsetHeight };
        const ox = (p.from.x + p.from.w / 2 - p.to.x) / cell;
        const oy = (p.from.y + p.from.h / 2 - p.to.y) / cell;
        const r = rng(`px${w}x${h}`);
        const cells: [number, number, number][] = [];
        let max = 0;
        for (let y = 0; y < Math.ceil(h / cell); y++)
          for (let x = 0; x < Math.ceil(w / cell); x++) {
            const d = Math.hypot(x + 0.5 - ox, y + 0.5 - oy);
            max = Math.max(max, d);
            cells.push([x, y, d]);
          }
        for (const c of cells) c[2] = (c[2] / (max || 1)) * 0.7 + r() * 0.3;
        const steps = 12;
        const mask = (k: number) => {
          let d = "";
          for (const [x, y, v] of cells) if (v <= k / steps) d += `M${x * cell} ${y * cell}h${cell}v${cell}h-${cell}z`;
          return `url("data:image/svg+xml,${encodeURIComponent(
            `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none' shape-rendering='crispEdges'><path d='${d}'/></svg>`,
          )}")`;
        };
        const frames = Array.from({ length: steps + 1 }, (_, k) => mask(k));
        if (!p.open) frames.reverse();
        const s = p.el.style;
        s.maskSize = "100% 100%";
        s.maskRepeat = "no-repeat";
        let i = 0;
        const tick = () => {
          if (i >= frames.length || !p.el.isConnected) {
            if (p.open) clearMask(p.el);
            resolve();
            return;
          }
          s.maskImage = frames[i++] ?? "";
          timers.set(p.el, win.setTimeout(tick, (p.open ? p.duration : p.duration * 0.7) / steps));
        };
        tick();
      });
    },

    ink(p) {
      const rule = doc.createElement("span");
      rule.setAttribute("aria-hidden", "true");
      rule.style.cssText =
        "position:absolute;z-index:3;left:0;right:0;top:-1px;height:2px;background:currentColor;transform-origin:0 50%;pointer-events:none";
      p.el.append(rule);
      const opts = { direction: dir(p), fill: "both" as const, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
      rule.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { ...opts, duration: p.duration * 0.5 });
      return p.el
        .animate(
          [
            { clipPath: "inset(-2px -40px 100% -40px)" },
            { clipPath: "inset(-2px -40px 100% -40px)", offset: 0.4 },
            { clipPath: "inset(-2px -40px -40px -40px)" },
          ],
          { ...opts, duration: p.open ? p.duration * 1.3 : p.duration * 0.8 },
        )
        .finished.finally(() => rule.remove());
    },

    inflate(p) {
      // A puff: out of the trigger round and small, past full size, back, and settled.
      // The origin rides in the keyframes: a primitive may own the inline one.
      const transformOrigin = origin(p);
      const radius = getComputedStyle(p.el).borderTopLeftRadius;
      const round = `${Math.min(p.to.w, p.to.h) / 2}px`;
      const out = "cubic-bezier(0.25, 1, 0.5, 1)";
      const sway = "cubic-bezier(0.45, 0, 0.55, 1)";
      if (!p.open)
        return p.el.animate(
          [
            { transform: "none", opacity: 1, easing: "ease-out" },
            { transform: "scale(1.03)", opacity: 1, offset: 0.3, easing: "ease-in" },
            { transform: "scale(0.4)", opacity: 0, borderRadius: round },
          ].map((k) => ({ ...k, transformOrigin })),
          { duration: p.duration * 0.75, fill: "both" },
        ).finished;
      // Squash and stretch (Comeau): stretched along its travel while it grows,
      // squashed as it lands, a smaller echo, rest; the two axes trade, so the
      // volume holds instead of the whole panel pulsing.
      return p.el.animate(
        [
          { transform: "scale(0.3, 0.22)", opacity: 0, borderRadius: round, easing: out },
          { opacity: 1, offset: 0.12, easing: out },
          { transform: "scale(0.95, 1.07)", borderRadius: radius, offset: 0.4, easing: sway },
          { transform: "scale(1.05, 0.955)", offset: 0.62, easing: sway },
          { transform: "scale(0.99, 1.012)", offset: 0.82, easing: sway },
          { transform: "none", opacity: 1, borderRadius: radius },
        ].map((k) => ({ ...k, transformOrigin })),
        { duration: p.duration * 1.6, fill: "both" },
      ).finished;
    },

    print(p) {
      // Two ink passes, each the panel's outline only (the accent, then the
      // text ink), slide in from either side and land in register; the panel
      // prints as they meet. Lines, not fills: overlapping fills read as a
      // flat block of mixed ink, not as two plates.
      const cs = getComputedStyle(p.el);
      const ink1 = cs.getPropertyValue("--primary").trim() || "currentColor";
      const ink2 = cs.getPropertyValue("--foreground").trim() || ink1;
      const blend = root.classList.contains("dark") ? "screen" : "multiply";
      const { x, y, w, h } = p.to;
      const total = p.duration * 1.3;
      const plate = (ink: string, dx: number, dy: number, delay: number) => {
        const el = doc.createElement("i");
        el.setAttribute("aria-hidden", "true");
        el.style.cssText = `position:fixed;z-index:49;pointer-events:none;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${cs.borderTopLeftRadius};box-shadow:inset 0 0 0 2px ${ink};mix-blend-mode:${blend}`;
        doc.body.append(el);
        const a = el.animate(
          [
            { transform: `translate(${dx}px, ${dy}px)`, opacity: 0, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { opacity: 1, offset: 0.1 },
            { transform: "none", opacity: 1, offset: 0.42 },
            { transform: "none", opacity: 0, offset: 0.7 },
            { transform: "none", opacity: 0 },
          ],
          { duration: total, delay: p.open ? delay : 0, direction: dir(p), fill: "both" },
        );
        void a.finished.finally(() => el.remove()).catch(() => undefined);
        return a;
      };
      const plates = [plate(ink1, -24, 3, 0), plate(ink2, 24, -3, 50)];
      // The sheet prints as the plates land: a quick, firm cut, no fade-through.
      const sheet = p.el.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.42 }, { opacity: 1 }],
        { duration: total + (p.open ? 50 : 0), direction: dir(p), fill: "both" },
      );
      return Promise.all([sheet, ...plates].map((a) => a.finished));
    },
  };

  // ── entrance cascade ───────────────────────────────────────────────────
  const MAX_ITEMS = 24;
  function entranceItems(container: HTMLElement): HTMLElement[] {
    let n: Element = container;
    // Through single wrappers down to the first level that holds several things.
    for (let depth = 0; depth < 6 && n.children.length === 1; depth++) n = n.children[0] as Element;
    let items = [...n.children];
    // A lone component (one card) cascades its own parts instead.
    const only = items[0];
    if (items.length === 1 && only && only.children.length > 1) items = [...only.children];
    return items
      .filter((el): el is HTMLElement => el instanceof HTMLElement && el.offsetParent !== null && !el.matches(OVERLAY))
      .slice(0, MAX_ITEMS);
  }

  function cascade(container: HTMLElement) {
    if (!root.hasAttribute("data-animation") || reduced()) return;
    const items = entranceItems(container);
    for (const el of items) el.removeAttribute("data-entering");
    if (items.length) void items[0]?.offsetWidth; // one reflow restarts every animation
    items.forEach((el, i) => {
      el.style.setProperty("--enter-i", String(i));
      el.setAttribute("data-entering", "");
    });
  }

  const onAnimationEnd = (e: AnimationEvent) => {
    const el = e.target as HTMLElement;
    if (el.hasAttribute?.("data-entering") && e.animationName.startsWith("bibz-")) {
      el.removeAttribute("data-entering");
      el.style.removeProperty("--enter-i");
    }
  };

  const timers = new WeakMap<HTMLElement, number>();
  const states = new WeakMap<HTMLElement, boolean>();

  function cancel(el: HTMLElement) {
    for (const a of el.getAnimations()) if (!("animationName" in a)) a.cancel();
    win.clearTimeout(timers.get(el));
    clearMask(el);
  }

  function play(el: HTMLElement, open: boolean) {
    if (states.get(el) === open) return;
    states.set(el, open);
    // Liquid panes refract through a lens cut to their size, once placed.
    if (open && materialId === "liquid")
      win.requestAnimationFrame(() => win.requestAnimationFrame(() => el.isConnected && lens(el)));
    if (reveal === "none" || reduced()) {
      el.removeAttribute("data-reveal-active");
      return;
    }
    const kind = reveal;
    const trigger = triggerOf(el);
    cancel(el);
    el.setAttribute("data-reveal-active", kind);
    const start = () => {
      const cs = getComputedStyle(el);
      // A menu opens many times a day: whatever the preset's tempo, a reveal stays short.
      const duration = Math.min(300, Math.max(120, ms(cs.getPropertyValue("--motion-duration-base"), 240)));
      const ease = cs.getPropertyValue("--motion-ease-enter").trim() || "ease-out";
      const to = rectOf(el);
      const from = trigger ? rectOf(trigger) : { x: to.x + to.w / 2, y: to.y, w: 0, h: 0 };
      el.style.setProperty("--reveal-out", `${Math.round(duration * CLOSING[kind])}ms`);
      void PLAYERS[kind]({ el, from, to, open, duration, ease }).catch(() => undefined);
    };
    if (!open) return start();
    // A popper is placed after mount (Floating UI measures first): hide the part
    // for two frames, then measure where it really is.
    el.style.opacity = "0";
    win.requestAnimationFrame(() =>
      win.requestAnimationFrame(() => {
        el.style.opacity = "";
        if (el.isConnected && states.get(el)) start();
      }),
    );
  }

  const scan = (n: Node) => {
    if (!(n instanceof HTMLElement)) return;
    for (const c of n.matches("[data-enter]") ? [n] : n.querySelectorAll<HTMLElement>("[data-enter]"))
      win.requestAnimationFrame(() => cascade(c));
    if (materialId === "liquid") win.requestAnimationFrame(() => lensButtons(n));
    const found = n.matches(OVERLAY) ? [n] : [...n.querySelectorAll<HTMLElement>(OVERLAY)];
    for (const el of found) if (OPEN_STATES.has(el.dataset.state ?? "")) play(el, true);
  };

  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "childList") r.addedNodes.forEach(scan);
      else if (r.attributeName === "data-enter" && r.target instanceof HTMLElement) cascade(r.target);
      else if (r.target instanceof HTMLElement && r.target.matches(OVERLAY)) {
        const open = OPEN_STATES.has(r.target.dataset.state ?? "");
        if (open || r.target.dataset.state === "closed") play(r.target, open);
      }
    }
  });
  let watching = false;
  let following = false;
  /** Observe the page and follow the pointer only while the theme on <html> has a use for it. */
  function wake() {
    const watch = reveal !== "none" || materialId === "liquid" || root.hasAttribute("data-animation");
    if (watch !== watching) {
      watching = watch;
      if (watch)
        observer.observe(doc.body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["data-state", "data-enter"],
        });
      else observer.disconnect();
    }
    glow = wantsPointer();
    const follow = glow || materialId === "liquid";
    if (follow !== following) {
      following = follow;
      if (follow) doc.addEventListener("pointermove", onMove, { passive: true });
      else doc.removeEventListener("pointermove", onMove);
    }
  }
  // A theme written on <html> without `update` (the exported CSS, a hand-set attribute).
  const themeObserver = new MutationObserver(wake);
  themeObserver.observe(root, { attributes: true, attributeFilter: ["data-animation", "data-shade", "data-backdrop"] });
  wake();
  doc.addEventListener("animationend", onAnimationEnd, true);
  doc.addEventListener("pointerdown", onDown, { capture: true, passive: true });

  return {
    update(material, next) {
      const variant = params.variant;
      params = materialParams(material.id, material.params);
      materialId = material.id;
      if (variant !== params.variant) {
        for (const f of lenses.values()) f.remove();
        lenses.clear();
        for (const el of doc.querySelectorAll<HTMLElement>("[data-lens]")) el.removeAttribute("data-lens");
      }
      reveal = next;
      if (material.id === "liquid") {
        tuneLiquid();
        lensButtons(doc);
      }
      wake();
    },
    destroy() {
      observer.disconnect();
      themeObserver.disconnect();
      doc.removeEventListener("pointermove", onMove);
      doc.removeEventListener("pointerdown", onDown, { capture: true });
      doc.removeEventListener("animationend", onAnimationEnd, true);
      if (frame) win.cancelAnimationFrame(frame);
      svg.remove();
      goo.remove();
      root.removeAttribute("data-engine");
    },
  };
}
