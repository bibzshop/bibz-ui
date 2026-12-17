/**
 * The studio's state. `useStudio` edits the site's theme live, with an undo
 * history, a change log and a "before" you can hold to compare. Small stores
 * link the control bubble to the stage without re-rendering either: `touch`
 * (which values the last change moved), `focus` (the control under the
 * pointer) and `dock` (where the bubble sits). Successive moves of one control
 * (a slider drag) merge into one undo step.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type Theme, useTheme } from "@/registry/core/lib/theme";
import { type Change, diffThemes } from "./describe";

export type ThemeUpdate = Theme | ((current: Theme) => Theme);

export const MODES = ["look", "style", "color", "material", "motion", "atmosphere", "type", "export"] as const;
export type StudioMode = (typeof MODES)[number];

export interface LogEntry {
  readonly id: number;
  readonly at: number;
  readonly changes: readonly Change[];
}

/* ── stores ──────────────────────────────────────────────────────────────── */

function signal<T>(initial: T, persist?: string) {
  let value = initial;
  if (persist) {
    try {
      const raw = localStorage.getItem(persist);
      if (raw !== null) value = { ...initial, ...(JSON.parse(raw) as T) };
    } catch {
      // Unreadable storage: the default stands.
    }
  }
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T | ((current: T) => T)) {
      value = typeof next === "function" ? (next as (current: T) => T)(value) : next;
      if (persist) {
        try {
          localStorage.setItem(persist, JSON.stringify(value));
        } catch {
          // Full or blocked storage: the choice lasts for the visit.
        }
      }
      for (const l of listeners) l();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

interface Signal<T> {
  get: () => T;
  subscribe: (l: () => void) => () => void;
}

function useSignal<T, S>(s: Signal<T>, select: (value: T) => S): S {
  const read = () => select(s.get());
  return useSyncExternalStore(s.subscribe, read, read);
}

/** The values the last change moved (`material.frost`, `radius`…) and a counter that ticks on every change. */
export const touch = signal<{ readonly keys: readonly string[]; readonly n: number }>({ keys: [], n: 0 });
/**
 * The control under the pointer or the keyboard focus: its key, so the stage can point at what it
 * reaches, and its name and explanation, for the bubble's footer.
 */
export const focus = signal<{ readonly key: string | null; readonly label?: string; readonly hint?: string }>({
  key: null,
});
export const useFocus = () => useSignal(focus, (f) => f);

export type DockSide = "l" | "r";
export type DockRow = "t" | "m" | "b";
export interface Dock {
  readonly side: DockSide;
  readonly row: DockRow;
  readonly open: boolean;
}
export const dock = signal<Dock>({ side: "r", row: "b", open: true }, "bibz-studio-dock");
export const useDock = () => useSignal(dock, (d) => d);

/**
 * What picking a style does: take its whole look (`keep` false) or keep the
 * user's colours, faces, icons and effects. `mine` holds what "its whole look"
 * replaced, so "keep mine" can bring it back.
 */
export const styleKeep = signal<{ readonly keep: boolean; readonly mine?: Partial<Theme> }>(
  { keep: false },
  "bibz-studio-style-keep",
);
export const useStyleKeep = () => useSignal(styleKeep, (s) => s);

export type ExportFormat = "json" | "css" | "registry";
export const exportFormat = signal<{ readonly format: ExportFormat }>({ format: "json" });
export const useExportFormat = () => useSignal(exportFormat, (f) => f.format);

/** `material.frost` is reached by the patterns `material.frost` and `material`. */
export const reaches = (patterns: readonly string[], key: string) =>
  patterns.some((p) => key === p || key.startsWith(`${p}.`));

/** A tick that changes each time a change moves one of `patterns` (0 until then). */
export function useTouched(patterns: readonly string[]): number {
  const last = useRef(0);
  return useSignal(touch, (t) => {
    if (t.n !== last.current && t.keys.some((k) => reaches(patterns, k))) last.current = t.n;
    return last.current;
  });
}

/** Whether the control under the pointer reaches one of `patterns`. */
export const useFocused = (patterns: readonly string[]): boolean =>
  useSignal(focus, (f) => f.key !== null && reaches(patterns, f.key));

/** Runs `play` shortly after a change moves one of `patterns`: the stage replays what the control drives. */
export function useAutoplay(patterns: readonly string[], play: () => void, delay = 260) {
  const tick = useTouched(patterns);
  const fn = useRef(play);
  fn.current = play;
  useEffect(() => {
    if (tick === 0) return;
    const id = window.setTimeout(() => fn.current(), delay);
    return () => window.clearTimeout(id);
  }, [tick, delay]);
}

/** Announces a change that is not a theme change (a "play" button in the bubble). */
export const announce = (...keys: string[]) => touch.set((t) => ({ keys, n: t.n + 1 }));

/* ── which values a change moved ─────────────────────────────────────────── */

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function keysOf(prefix: string, a: object | undefined, b: object | undefined): string[] {
  const x = (a ?? {}) as Record<string, unknown>;
  const y = (b ?? {}) as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])]
    .filter((k) => !same(x[k], y[k]))
    .map((k) => `${prefix}.${k}`);
}

export function touchedKeys(a: Theme, b: Theme): string[] {
  const out: string[] = [];
  const add = (changed: boolean, key: string) => {
    if (changed) out.push(key);
  };
  add(a.name !== b.name, "name");
  add(a.skin !== b.skin, "skin");
  add(a.mode !== b.mode, "mode");
  add(a.palette !== b.palette, "palette");
  add(a.hue !== b.hue, "hue");
  add(a.chroma !== b.chroma, "chroma");
  add(a.effect !== b.effect, "effect");
  add(a.texture !== b.texture, "texture");
  add(a.motion !== b.motion, "reduced");
  if (typeof a.animation === "object" && typeof b.animation === "object")
    out.push(...keysOf("motion", a.animation, b.animation).filter((k) => k !== "motion.name"));
  else add(!same(a.animation, b.animation), "animation");
  add(a.material.id !== b.material.id, "material.id");
  if (a.material.id === b.material.id) out.push(...keysOf("material", a.material.params, b.material.params));
  add(a.material.reveal !== b.material.reveal, "reveal");
  add(a.atmosphere.backdrop !== b.atmosphere.backdrop, "backdrop");
  add(!same(a.atmosphere.colors, b.atmosphere.colors), "backdrop.colors");
  out.push(...keysOf("finish", a.atmosphere.targets, b.atmosphere.targets));
  add(a.atmosphere.vignette !== b.atmosphere.vignette, "vignette");
  add(a.atmosphere.glow !== b.atmosphere.glow, "glow");
  add(a.tweaks.radius !== b.tweaks.radius, "radius");
  add(a.tweaks.shadow !== b.tweaks.shadow, "shadow");
  out.push(...keysOf("color", a.tweaks.colors, b.tweaks.colors), ...keysOf("color", a.tweaks.dark, b.tweaks.dark));
  out.push(...keysOf("icons", a.icons, b.icons), ...keysOf("font", a.fonts, b.fonts));
  // A whole theme replaced (a look, a drawn theme, a revert): nothing to point at. Counted by
  // layer, so a colour scheme (five colours in two modes) or a style's whole look still points.
  const keys = [...new Set(out)];
  return new Set(keys.map((k) => k.split(".")[0])).size > 9 ? ["look"] : keys;
}

/* ── the theme, with history ─────────────────────────────────────────────── */

const MERGE_MS = 900;
const LIMIT = 80;

export function useStudio() {
  const { theme: live, setTheme } = useTheme();
  // While "before" is held the site shows an older theme; the studio keeps editing the real one.
  const held = useRef<Theme | null>(null);
  const [peeking, setPeeking] = useState(false);
  const theme = held.current ?? live;
  const [origin] = useState(theme);
  const [past, setPast] = useState<Theme[]>([]);
  const [future, setFuture] = useState<Theme[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const last = useRef<{ keys: string; at: number } | null>(null);
  const nextId = useRef(1);

  const record = useCallback((from: Theme, to: Theme, mergeable: boolean) => {
    const changes = diffThemes(from, to);
    if (changes.length === 0) return false;
    const keys = changes.map((c) => c.key).join("|");
    const now = Date.now();
    const merge = mergeable && last.current?.keys === keys && now - last.current.at < MERGE_MS;
    last.current = { keys, at: now };
    setLog((entries) => {
      const entry = { id: nextId.current++, at: now, changes };
      return merge && entries[0]
        ? [{ ...entry, id: entries[0].id }, ...entries.slice(1)]
        : [entry, ...entries].slice(0, LIMIT);
    });
    if (!merge) setPast((p) => [...p, from].slice(-LIMIT));
    return true;
  }, []);

  const show = useCallback(
    (from: Theme, to: Theme) => {
      held.current = null;
      setPeeking(false);
      touch.set((t) => ({ keys: touchedKeys(from, to), n: t.n + 1 }));
      setTheme(to);
    },
    [setTheme],
  );

  const update = useCallback(
    (next: ThemeUpdate) => {
      const to = typeof next === "function" ? next(theme) : next;
      if (record(theme, to, true)) setFuture([]);
      show(theme, to);
    },
    [theme, record, show],
  );

  const step = useCallback(
    (to: Theme, word: "Undo" | "Redo") => {
      last.current = null;
      setLog((entries) => [
        {
          id: nextId.current++,
          at: Date.now(),
          changes: diffThemes(theme, to).map((c) => ({ ...c, text: `${word}: ${c.text}` })),
        },
        ...entries,
      ]);
      show(theme, to);
    },
    [theme, show],
  );

  const undo = useCallback(() => {
    const prev = past.at(-1);
    if (!prev) return;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [theme, ...f]);
    step(prev, "Undo");
  }, [past, theme, step]);

  const redo = useCallback(() => {
    const next = future[0];
    if (!next) return;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, theme]);
    step(next, "Redo");
  }, [future, theme, step]);

  /** Back to the theme the site had when the studio opened. */
  const revert = useCallback(() => {
    last.current = null;
    if (record(theme, origin, false)) setFuture([]);
    show(theme, origin);
  }, [theme, origin, record, show]);

  /** The theme as it was one step ago (or at opening), shown while `on`. */
  const before = past.at(-1) ?? origin;
  const peek = useCallback(
    (on: boolean) => {
      if (on && !held.current && !same(before, theme)) {
        held.current = theme;
        setPeeking(true);
        setTheme(before);
      } else if (!on && held.current) {
        const back = held.current;
        held.current = null;
        setPeeking(false);
        setTheme(back);
      }
    },
    [before, theme, setTheme],
  );

  return {
    theme,
    update,
    undo,
    redo,
    revert,
    peek,
    peeking,
    canPeek: peeking || !same(before, theme),
    origin,
    log,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
}

export type Studio = ReturnType<typeof useStudio>;

export interface StudioValue extends Studio {
  readonly mode: StudioMode;
  readonly setMode: (mode: StudioMode) => void;
}

export const StudioContext = createContext<StudioValue | null>(null);

export function useStudioContext(): StudioValue {
  const value = useContext(StudioContext);
  if (!value) throw new Error("useStudioContext must be used inside the studio page");
  return value;
}
