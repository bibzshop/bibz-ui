/**
 * The studio's state: the site's theme edited live, an undo history, the
 * "before" you hold to compare, the parts locked while shuffling, and the
 * themes kept on this device. A value that moves (a slider, a colour) is a
 * `draft`: painted on the stage at once, written to React when it settles.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { parseTheme, type Theme, useTheme } from "@/registry/core/lib/theme";
import { diffThemes } from "./describe";
import { cancelPaint, paint, replayFrames } from "./live";
import { decodeTheme, keepLocked, PARTS, type Part, same } from "./theme-ops";

export type ThemeUpdate = Theme | ((current: Theme) => Theme);

/* ── what is kept on the device ──────────────────────────────────────────── */

function stored<T>(key: string, initial: T, read: (raw: unknown) => T) {
  let value = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) value = read(JSON.parse(raw));
  } catch {
    // Unreadable storage: the default stands.
  }
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  return {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Full or blocked storage: the choice lasts for the visit.
      }
      for (const l of listeners) l();
    },
    use: () => useSyncExternalStore(subscribe, () => value),
  };
}

export const locks = stored<readonly Part[]>("bibz-studio-locks", [], (raw) =>
  PARTS.map((p) => p.id).filter((p) => Array.isArray(raw) && raw.includes(p)),
);
export const toggleLock = (part: Part) => {
  const now = locks.get();
  locks.set(now.includes(part) ? now.filter((p) => p !== part) : [...now, part]);
};

export interface SavedTheme {
  readonly id: string;
  readonly theme: Theme;
}
export const saved = stored<readonly SavedTheme[]>("bibz-studio-saved", [], (raw) =>
  Array.isArray(raw)
    ? raw.flatMap((x: { id?: unknown; theme?: unknown }) =>
        typeof x?.id === "string" ? [{ id: x.id, theme: parseTheme(x.theme) }] : [],
      )
    : [],
);

/* ── the theme, with history ─────────────────────────────────────────────── */

/** Successive steps of one control (arrow keys on a slider, typing a name) are one undo. */
const MERGE_MS = 900;
/** How long a colour rests before it is written. */
const SETTLE_MS = 320;
const LIMIT = 100;

interface Step {
  readonly theme: Theme;
  /** The whole look the theme was tuned from. */
  readonly look: Theme;
}

export interface Notice {
  readonly id: number;
  readonly text: string;
  readonly action?: { readonly label: string; readonly run: () => void };
}

/** The theme a link carries (`/theme#t=…`), read once. */
const sharedTheme = () => decodeTheme(/^#t=(.+)$/.exec(window.location.hash)?.[1]);

export function useStudio() {
  const { theme, setTheme } = useTheme();
  const now = useRef(theme);
  now.current = theme;
  const draftRef = useRef<Theme | null>(null);
  const settle = useRef(0);
  const look = useRef(theme);
  const last = useRef<{ keys: string; at: number } | null>(null);
  const [past, setPast] = useState<readonly Step[]>([]);
  const [future, setFuture] = useState<readonly Step[]>([]);
  const [peeking, setPeeking] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [said, setSaid] = useState("");

  const say = useCallback((text: string, action?: Notice["action"]) => {
    setNotice({ id: performance.now(), text, action });
  }, []);

  const write = useCallback(
    (to: Theme) => {
      window.clearTimeout(settle.current);
      draftRef.current = null;
      cancelPaint();
      now.current = to;
      setTheme(to);
    },
    [setTheme],
  );

  /** One change, written and undoable. `whole` = a new look: what "before" compares with from now on. */
  const edit = useCallback(
    (update: ThemeUpdate, { whole = false }: { whole?: boolean } = {}) => {
      const from = now.current;
      const to = typeof update === "function" ? update(draftRef.current ?? from) : update;
      const changes = diffThemes(from, to);
      if (changes.length === 0) {
        // Nothing moved in the end: the stage goes back to what is written.
        if (draftRef.current) paint(from);
        draftRef.current = null;
        return;
      }
      const keys = changes.map((c) => c.key).join("|");
      const at = Date.now();
      const merge = !whole && last.current?.keys === keys && at - last.current.at < MERGE_MS;
      last.current = { keys, at };
      const step = { theme: from, look: look.current };
      if (!merge) setPast((p) => [...p, step].slice(-LIMIT));
      setFuture([]);
      setSaid(changes.length > 3 ? `Now ${to.name}` : changes.map((c) => c.text).join(", "));
      if (whole) look.current = to;
      write(to);
      if (whole) replayFrames();
    },
    [write],
  );

  /** A value on the move: painted, not written. Call `commit` when it is let go, or let it settle. */
  const draft = useCallback(
    (update: (current: Theme) => Theme, settles = false) => {
      draftRef.current = update(draftRef.current ?? now.current);
      paint(draftRef.current);
      window.clearTimeout(settle.current);
      if (settles) settle.current = window.setTimeout(() => draftRef.current && edit(draftRef.current), SETTLE_MS);
    },
    [edit],
  );
  const commit = useCallback(() => {
    if (draftRef.current) edit(draftRef.current);
  }, [edit]);

  /** A whole look, minus what is locked. */
  const wear = useCallback((next: Theme) => edit((t) => keepLocked(t, next, locks.get()), { whole: true }), [edit]);

  const travel = useCallback(
    (list: readonly Step[], word: string) => {
      const step = list.at(-1);
      if (!step) return;
      last.current = null;
      const here = { theme: now.current, look: look.current };
      if (word === "Undone") {
        setPast((p) => p.slice(0, -1));
        setFuture((f) => [...f, here]);
      } else {
        setFuture((f) => f.slice(0, -1));
        setPast((p) => [...p, here]);
      }
      const changes = diffThemes(now.current, step.theme);
      setSaid(`${word}: ${changes.length > 3 ? step.theme.name : changes.map((c) => c.text).join(", ")}`);
      look.current = step.look;
      write(step.theme);
      if (changes.length > 3) replayFrames();
    },
    [write],
  );
  const undo = useCallback(() => travel(past, "Undone"), [travel, past]);
  const redo = useCallback(() => travel(future, "Redone"), [travel, future]);

  // Before = the look you started tuning from; right after picking one, the theme you had.
  const before = same(look.current, theme) ? past.at(-1)?.theme : look.current;
  const canPeek = before !== undefined && !same(before, theme);
  const peek = useCallback(
    (on: boolean) => {
      if (on && !before) return;
      setPeeking(on);
      paint(on && before ? before : now.current);
    },
    [before],
  );

  // A shared link is worn once, then leaves the address bar: a reload keeps later changes.
  useEffect(() => {
    const read = () => {
      const shared = sharedTheme();
      if (!shared) return;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      if (same(shared, now.current)) return;
      const mine = now.current;
      edit(shared, { whole: true });
      say(`Opened "${shared.name}" from a link.`, { label: "Back to mine", run: () => edit(mine, { whole: true }) });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [edit, say]);

  useEffect(() => () => window.clearTimeout(settle.current), []);

  /** Keeps the theme on this device, under its name. */
  const save = useCallback(() => {
    const t = now.current;
    const list = saved.get();
    const known = list.find((s) => s.theme.name === t.name);
    saved.set(
      known
        ? list.map((s) => (s === known ? { ...s, theme: t } : s))
        : [{ id: crypto.randomUUID(), theme: t }, ...list],
    );
    say(known ? `Updated "${t.name}".` : `Saved "${t.name}" on this device.`);
  }, [say]);
  const forget = useCallback(
    (id: string) => {
      const list = saved.get();
      const gone = list.find((s) => s.id === id);
      if (!gone) return;
      saved.set(list.filter((s) => s !== gone));
      say(`Deleted "${gone.theme.name}".`, { label: "Undo", run: () => saved.set(list) });
    },
    [say],
  );

  return useMemo(
    () => ({
      theme,
      edit,
      draft,
      commit,
      wear,
      undo,
      redo,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      peek,
      peeking,
      canPeek,
      save,
      forget,
      notice,
      setNotice,
      say,
      said,
    }),
    [
      theme,
      edit,
      draft,
      commit,
      wear,
      undo,
      redo,
      past,
      future,
      peek,
      peeking,
      canPeek,
      save,
      forget,
      notice,
      say,
      said,
    ],
  );
}

export type Studio = ReturnType<typeof useStudio>;
export const StudioContext = createContext<Studio | null>(null);

export function useStudioContext(): Studio {
  const value = useContext(StudioContext);
  if (!value) throw new Error("useStudioContext must be used inside the studio page");
  return value;
}
