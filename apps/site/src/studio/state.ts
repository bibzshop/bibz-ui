/**
 * The studio edits the site's theme live, with an undo history and a change
 * log. Successive moves of one control (a slider drag) merge into one step.
 */
import { useCallback, useRef, useState } from "react";
import { type Theme, useTheme } from "@/registry/core/lib/theme";
import { type Change, diffThemes } from "./describe";

export type ThemeUpdate = Theme | ((current: Theme) => Theme);

export interface LogEntry {
  readonly id: number;
  readonly at: number;
  readonly changes: readonly Change[];
}

const MERGE_MS = 900;
const LIMIT = 80;

export function useStudio() {
  const { theme, setTheme } = useTheme();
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

  const update = useCallback(
    (next: ThemeUpdate) => {
      const to = typeof next === "function" ? next(theme) : next;
      if (record(theme, to, true)) setFuture([]);
      setTheme(to);
    },
    [theme, setTheme, record],
  );

  const undo = useCallback(() => {
    const prev = past.at(-1);
    if (!prev) return;
    last.current = null;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [theme, ...f]);
    setLog((entries) => [
      {
        id: nextId.current++,
        at: Date.now(),
        changes: diffThemes(theme, prev).map((c) => ({ ...c, text: `Undo: ${c.text}` })),
      },
      ...entries,
    ]);
    setTheme(prev);
  }, [past, theme, setTheme]);

  const redo = useCallback(() => {
    const next = future[0];
    if (!next) return;
    last.current = null;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, theme]);
    setLog((entries) => [
      {
        id: nextId.current++,
        at: Date.now(),
        changes: diffThemes(theme, next).map((c) => ({ ...c, text: `Redo: ${c.text}` })),
      },
      ...entries,
    ]);
    setTheme(next);
  }, [future, theme, setTheme]);

  /** Back to the theme the site had when the studio opened. */
  const revert = useCallback(() => {
    last.current = null;
    if (record(theme, origin, false)) setFuture([]);
    setTheme(origin);
  }, [theme, origin, setTheme, record]);

  return { theme, update, undo, redo, revert, origin, log, canUndo: past.length > 0, canRedo: future.length > 0 };
}

export type Studio = ReturnType<typeof useStudio>;
