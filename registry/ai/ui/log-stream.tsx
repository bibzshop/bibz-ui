"use client";

/**
 * Log stream — a real-time structured log: a latency tape on top (point at a tick to read it, click
 * or Enter to jump to its row; with the keyboard it is one slider), level filters with counts,
 * full-text search with highlighted matches, a live / paused switch that buffers what arrives, and
 * rows that open on their JSON. Distinct from `log-view` (raw ANSI terminal output).
 * Only what needs a look has a colour: warnings, errors, slow or failed calls. A narrow container
 * folds each row on two lines. Rows away from the view are not laid out, and a row renders again
 * only when it changes. `effect` sets the surface material (inherits the global effect).
 * Parts: `LogStream`, `LogStreamTickTape`, `LogStreamToolbar`, `LogStreamList`,
 * `LogStreamRow`, `useLogStream`.
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { codeColor } from "@/registry/ai/lib/code-theme";
import { Button } from "@/registry/base/ui/button";
import { useCopy } from "@/registry/base/ui/copy-button";
import { Input } from "@/registry/base/ui/input";
import { ArrowDownIcon, CheckIcon, CopyIcon, PauseIcon, PlayIcon, SearchIcon, XIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type LogStreamLevel = "debug" | "info" | "warn" | "error";

export interface LogStreamEntry {
  readonly id: string;
  readonly timestamp: string | number | Date;
  readonly level: LogStreamLevel;
  readonly service?: string;
  readonly message: string;
  readonly durationMs?: number;
  readonly statusCode?: number;
  readonly metadata?: Record<string, unknown>;
}

export interface LogStreamLabels {
  readonly region: string;
  readonly searchPlaceholder: string;
  readonly clearSearch: string;
  readonly allLevels: string;
  readonly live: string;
  readonly paused: string;
  readonly pause: string;
  readonly resume: string;
  readonly buffered: (count: number) => string;
  readonly copyJson: string;
  readonly copiedJson: string;
  readonly expandRow: string;
  readonly collapseRow: string;
  /** Names the tape, on screen and for a screen reader. */
  readonly tickTapeLabel: string;
  readonly empty: string;
  readonly noMatches: string;
}

const defaultLabels: LogStreamLabels = {
  region: "Structured log stream",
  searchPlaceholder: "Filter…",
  clearSearch: "Clear search",
  allLevels: "All",
  live: "Live",
  paused: "Paused",
  pause: "Pause live stream",
  resume: "Resume live stream",
  buffered: (count) => `${count} new`,
  copyJson: "Copy row JSON",
  copiedJson: "Copied",
  expandRow: "Expand log details",
  collapseRow: "Collapse log details",
  tickTapeLabel: "Latency",
  empty: "Waiting for structured log events…",
  noMatches: "No log entries match the active filters.",
};

const LEVELS: readonly LogStreamLevel[] = ["debug", "info", "warn", "error"];

const LEVEL_NAME: Record<LogStreamLevel, string> = {
  debug: "Debug",
  info: "Info",
  warn: "Warn",
  error: "Error",
};

const LEVEL_TEXT: Record<LogStreamLevel, string> = {
  debug: "text-subtle-foreground",
  info: "text-muted-foreground",
  warn: "text-warning",
  error: "text-destructive",
};

const LEVEL_DOT_CLASSES: Record<LogStreamLevel, string> = {
  debug: "bg-line-strong",
  info: "bg-info",
  warn: "bg-warning",
  error: "bg-destructive",
};

/** On a tinted row the quietest text goes one step up, or it would not read. */
const LEVEL_ROW_CLASSES: Record<LogStreamLevel, string> = {
  debug: "",
  info: "",
  warn: "bg-warning/8 shadow-[inset_2px_0_0_var(--color-warning)] [--text-subtle:var(--text-muted)]",
  error: "bg-destructive/8 shadow-[inset_2px_0_0_var(--color-destructive)] [--text-subtle:var(--text-muted)]",
};

const HTTP_METHOD = /^(GET|HEAD|POST|PUT|PATCH|DELETE)\s/;

/** Pill and touch sizing shared by the toolbar's controls. */
const PILL =
  "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-(--button-radius) px-2 text-xs text-muted-foreground outline-none transition-colors duration-fast hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:text-accent-foreground pointer-coarse:h-10 pointer-coarse:px-3";
const TOUCH_HIT = "relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2";

/** Formats a log timestamp deterministically as `HH:MM:SS.mmm` (UTC for ISO/Date/epoch). */
export function formatLogTimestamp(value: string | number | Date): string {
  if (typeof value === "string" && /^\d{2}:\d{2}:\d{2}(\.\d{1,3})?$/.test(value)) {
    return value;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  const ms = String(date.getUTCMilliseconds()).padStart(3, "0");
  return `${hh}:${mm}:${ss}.${ms}`;
}

/** Formats duration in milliseconds cleanly (`42ms`, `1.24s`). */
export function formatLogDuration(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs < 0) return "0ms";
  if (durationMs < 1000) return `${Math.round(durationMs)}ms`;
  return `${(durationMs / 1000).toFixed(2)}s`;
}

function statusCodeTone(statusCode: number): string {
  if (statusCode >= 500) return "text-destructive";
  if (statusCode >= 400) return "text-warning";
  return "text-muted-foreground";
}

function durationTone(durationMs: number): string {
  if (durationMs >= 1000) return "text-destructive";
  if (durationMs >= 300) return "text-warning";
  return "text-muted-foreground";
}

function tickColorClass(entry: LogStreamEntry): string {
  if (entry.level === "error" || (entry.statusCode !== undefined && entry.statusCode >= 500)) {
    return "bg-destructive";
  }
  if (entry.level === "warn" || (entry.statusCode !== undefined && entry.statusCode >= 400)) {
    return "bg-warning";
  }
  return "bg-line-strong";
}

function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx] ?? 0;
}

function matchesSearch(entry: LogStreamEntry, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (entry.message.toLowerCase().includes(normalizedQuery)) return true;
  if (entry.service?.toLowerCase().includes(normalizedQuery)) return true;
  if (entry.level.includes(normalizedQuery)) return true;
  if (entry.statusCode !== undefined && String(entry.statusCode).includes(normalizedQuery)) return true;
  if (entry.metadata) {
    try {
      if (JSON.stringify(entry.metadata).toLowerCase().includes(normalizedQuery)) return true;
    } catch {
      // Ignore unserializable metadata
    }
  }
  return false;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  for (let match = lower.indexOf(q); match >= 0; match = lower.indexOf(q, cursor)) {
    if (match > cursor) nodes.push(text.slice(cursor, match));
    nodes.push(
      <mark key={match} className="rounded-[2px] bg-warning/35 px-0.5 text-inherit">
        {text.slice(match, match + q.length)}
      </mark>,
    );
    cursor = match + q.length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

/** The message, its leading HTTP method ("GET /…") tinted. */
function MessageText({ message, query }: { message: string; query: string }) {
  const method = HTTP_METHOD.exec(message)?.[1];
  if (!method) return <HighlightedText text={message} query={query} />;
  return (
    <>
      <span data-slot="log-stream-method" className="font-semibold">
        <HighlightedText text={method} query={query} />
      </span>
      <HighlightedText text={message.slice(method.length)} query={query} />
    </>
  );
}

/** Lightweight token-colored JSON viewer (zero external parser deps). */
function JsonValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null) return <span style={{ color: codeColor("keyword") }}>null</span>;
  if (typeof value === "boolean") return <span style={{ color: codeColor("keyword") }}>{String(value)}</span>;
  if (typeof value === "number") return <span style={{ color: codeColor("number") }}>{String(value)}</span>;
  if (typeof value === "string") return <span style={{ color: codeColor("string") }}>&quot;{value}&quot;</span>;

  const indent = "  ".repeat(depth);
  const childIndent = "  ".repeat(depth + 1);

  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return (
      <>
        <span className="text-subtle-foreground">[</span>
        {"\n"}
        {value.map((item, i) => (
          <span key={i}>
            {childIndent}
            <JsonValue value={item} depth={depth + 1} />
            {i < value.length - 1 ? <span className="text-subtle-foreground">,</span> : null}
            {"\n"}
          </span>
        ))}
        {indent}
        <span className="text-subtle-foreground">]</span>
      </>
    );
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return <span className="text-subtle-foreground">{"{}"}</span>;
    return (
      <>
        <span className="text-subtle-foreground">{"{"}</span>
        {"\n"}
        {entries.map(([k, v], i) => (
          <span key={k}>
            {childIndent}
            <span style={{ color: codeColor("function") }}>{k}</span>
            <span className="text-subtle-foreground">: </span>
            <JsonValue value={v} depth={depth + 1} />
            {i < entries.length - 1 ? <span className="text-subtle-foreground">,</span> : null}
            {"\n"}
          </span>
        ))}
        {indent}
        <span className="text-subtle-foreground">{"}"}</span>
      </>
    );
  }

  return <span className="text-foreground">{String(value)}</span>;
}

export interface LogStreamContextValue {
  readonly allEntries: readonly LogStreamEntry[];
  readonly visibleEntries: readonly LogStreamEntry[];
  readonly filteredEntries: readonly LogStreamEntry[];
  readonly counts: Readonly<Record<LogStreamLevel, number>>;
  readonly selectedLevels: ReadonlySet<LogStreamLevel>;
  readonly toggleLevel: (level: LogStreamLevel) => void;
  readonly resetLevels: () => void;
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly follow: boolean;
  readonly setFollow: (follow: boolean) => void;
  readonly bufferedCount: number;
  readonly expandedIds: ReadonlySet<string>;
  readonly toggleExpanded: (id: string) => void;
  readonly highlightedId: string | null;
  readonly jumpToEntry: (id: string) => void;
  readonly registerRowElement: (id: string, el: HTMLElement | null) => void;
  readonly listViewportRef: React.RefObject<HTMLDivElement | null>;
  readonly formatTimestamp: (value: string | number | Date) => string;
  readonly labels: LogStreamLabels;
}

const LogStreamContext = createContext<LogStreamContextValue | null>(null);

export function useLogStream(): LogStreamContextValue {
  const ctx = useContext(LogStreamContext);
  if (!ctx) throw new Error("LogStream parts must be used inside <LogStream>.");
  return ctx;
}

export interface LogStreamProps extends React.ComponentProps<"div"> {
  /** Structured log entries in chronological order (oldest → newest). */
  entries: readonly LogStreamEntry[];
  /** Controlled live follow state (`false` pauses stream and buffers incoming rows). */
  follow?: boolean;
  defaultFollow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  /** Controlled search query. */
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Initial active level filter (empty/omitted shows all levels). */
  defaultLevels?: readonly LogStreamLevel[];
  /** Custom timestamp formatter. */
  formatTimestamp?: (value: string | number | Date) => string;
  labels?: Partial<LogStreamLabels>;
  /** Surface material; inherits the global `data-effect` when omitted. */
  effect?: EffectProp;
}

function LogStream({
  entries,
  follow: followProp,
  defaultFollow = true,
  onFollowChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  defaultLevels,
  formatTimestamp = formatLogTimestamp,
  labels: labelsProp,
  effect,
  className,
  children,
  ...props
}: LogStreamProps) {
  const labels = useMemo(() => ({ ...defaultLabels, ...labelsProp }), [labelsProp]);
  const fx = useActiveEffect(effect);

  const [innerFollow, setInnerFollow] = useState(defaultFollow);
  const follow = followProp ?? innerFollow;
  const setFollow = useCallback(
    (next: boolean) => {
      if (followProp === undefined) setInnerFollow(next);
      onFollowChange?.(next);
    },
    [followProp, onFollowChange],
  );

  const [innerQuery, setInnerQuery] = useState(defaultQuery);
  const query = queryProp ?? innerQuery;
  const setQuery = useCallback(
    (next: string) => {
      if (queryProp === undefined) setInnerQuery(next);
      onQueryChange?.(next);
    },
    [queryProp, onQueryChange],
  );

  const [selectedLevels, setSelectedLevels] = useState<Set<LogStreamLevel>>(() => new Set(defaultLevels ?? []));
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Snapshot entries while paused so incoming rows are buffered instead of shifting rows under inspection
  const [pausedSnapshot, setPausedSnapshot] = useState<readonly LogStreamEntry[] | null>(null);
  const latestEntriesRef = useRef(entries);
  latestEntriesRef.current = entries;

  useEffect(() => {
    if (follow) {
      setPausedSnapshot(null);
    } else {
      setPausedSnapshot((prev) => prev ?? latestEntriesRef.current);
    }
  }, [follow]);

  const visibleEntries = follow || !pausedSnapshot ? entries : pausedSnapshot;

  const bufferedCount = useMemo(() => {
    if (follow || !pausedSnapshot) return 0;
    const seenIds = new Set(pausedSnapshot.map((e) => e.id));
    let added = 0;
    for (const entry of entries) {
      if (!seenIds.has(entry.id)) added += 1;
    }
    return added;
  }, [entries, follow, pausedSnapshot]);

  const counts = useMemo(() => {
    const map: Record<LogStreamLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 };
    for (const entry of visibleEntries) {
      map[entry.level] += 1;
    }
    return map;
  }, [visibleEntries]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleEntries.filter((entry) => {
      if (selectedLevels.size > 0 && !selectedLevels.has(entry.level)) return false;
      return matchesSearch(entry, q);
    });
  }, [visibleEntries, selectedLevels, query]);

  const toggleLevel = useCallback((level: LogStreamLevel) => {
    setSelectedLevels((prev) => {
      const next = new Set(prev);
      if (next.has(level)) {
        next.delete(level);
      } else {
        next.add(level);
      }
      if (next.size === LEVELS.length) next.clear();
      return next;
    });
  }, []);

  const resetLevels = useCallback(() => {
    setSelectedLevels(new Set());
  }, []);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const rowElementsRef = useRef(new Map<string, HTMLElement>());
  const listViewportRef = useRef<HTMLDivElement | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const registerRowElement = useCallback((id: string, el: HTMLElement | null) => {
    if (el) rowElementsRef.current.set(id, el);
    else rowElementsRef.current.delete(id);
  }, []);

  const jumpToEntry = useCallback(
    (id: string) => {
      setFollow(false);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      setHighlightedId(id);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedId((curr) => (curr === id ? null : curr));
      }, 1800);

      requestAnimationFrame(() => {
        const el = rowElementsRef.current.get(id);
        if (el && typeof el.scrollIntoView === "function") {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    },
    [setFollow],
  );

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const value: LogStreamContextValue = {
    allEntries: entries,
    visibleEntries,
    filteredEntries,
    counts,
    selectedLevels,
    toggleLevel,
    resetLevels,
    query,
    setQuery,
    follow,
    setFollow,
    bufferedCount,
    expandedIds,
    toggleExpanded,
    highlightedId,
    jumpToEntry,
    registerRowElement,
    listViewportRef,
    formatTimestamp,
    labels,
  };

  return (
    <LogStreamContext.Provider value={value}>
      <div
        role="region"
        aria-label={labels.region}
        data-slot="log-stream"
        data-follow={follow}
        {...effectProps(effect)}
        className={cn(
          "@container/log-stream relative flex min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-base surface-base text-foreground shadow-base",
          effectClass(fx),
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <LogStreamTickTape />
            <LogStreamToolbar />
            <LogStreamList />
          </>
        )}
      </div>
    </LogStreamContext.Provider>
  );
}

export interface LogStreamTickTapeProps extends React.ComponentProps<"div"> {
  /** Maximum number of recent filtered ticks shown in the tape. */
  maxTicks?: number;
}

function LogStreamTickTape({ maxTicks = 80, className, ...props }: LogStreamTickTapeProps) {
  const { filteredEntries, highlightedId, jumpToEntry, formatTimestamp, labels } = useLogStream();
  const tapeRef = useRef<HTMLDivElement>(null);
  const [pointedId, setPointedId] = useState<string | null>(null);

  const ticks = useMemo(() => filteredEntries.slice(-maxTicks), [filteredEntries, maxTicks]);
  const durations = useMemo(
    () => ticks.map((e) => e.durationMs).filter((d): d is number => typeof d === "number" && Number.isFinite(d)),
    [ticks],
  );
  const maxDuration = useMemo(() => Math.max(1, ...durations), [durations]);
  const p95Duration = useMemo(() => percentile(durations, 95), [durations]);

  const at = pointedId ? ticks.findIndex((t) => t.id === pointedId) : -1;
  const pointed = ticks[at];
  const point = (index: number) => setPointedId(ticks[Math.min(ticks.length - 1, Math.max(0, index))]?.id ?? null);
  const describe = (entry: LogStreamEntry) =>
    [
      entry.level,
      entry.service,
      entry.durationMs === undefined ? undefined : formatLogDuration(entry.durationMs),
      entry.message,
    ]
      .filter(Boolean)
      .join(", ");

  // The nearest tick answers: a bar 4px wide is never the target.
  const nearest = (clientX: number) => {
    const bars = tapeRef.current?.children;
    if (!bars?.length) return undefined;
    let best = 0;
    let distance = Number.POSITIVE_INFINITY;
    for (let i = 0; i < bars.length; i++) {
      const box = bars[i]?.getBoundingClientRect();
      const away = box ? Math.abs(clientX - (box.left + box.width / 2)) : Number.POSITIVE_INFINITY;
      if (away < distance) {
        distance = away;
        best = i;
      }
    }
    return ticks[best];
  };

  return (
    <div
      data-slot="log-stream-tick-tape"
      className={cn("flex flex-col gap-1 border-line border-b px-3 pt-2 pb-2.5", className)}
      {...props}
    >
      <div className="flex min-h-4 min-w-0 items-center gap-2 text-2xs text-muted-foreground tabular-nums">
        {pointed ? (
          <>
            <span className="shrink-0 font-mono">{formatTimestamp(pointed.timestamp)}</span>
            {pointed.durationMs !== undefined ? (
              <span className={cn("shrink-0 font-mono", durationTone(pointed.durationMs))}>
                {formatLogDuration(pointed.durationMs)}
              </span>
            ) : null}
            <span className="min-w-0 truncate text-foreground">{pointed.message}</span>
          </>
        ) : (
          <>
            <span className="font-medium text-foreground">{labels.tickTapeLabel}</span>
            {durations.length > 0 ? (
              <span className="ml-auto font-mono">
                p95 {formatLogDuration(p95Duration)} · max {formatLogDuration(maxDuration)}
              </span>
            ) : null}
          </>
        )}
      </div>

      <div
        ref={tapeRef}
        data-slot="log-stream-ticks"
        {...(ticks.length > 0
          ? {
              role: "slider",
              tabIndex: 0,
              "aria-label": labels.tickTapeLabel,
              "aria-valuemin": 1,
              "aria-valuemax": ticks.length,
              "aria-valuenow": at < 0 ? ticks.length : at + 1,
              "aria-valuetext": describe(pointed ?? (ticks[ticks.length - 1] as LogStreamEntry)),
            }
          : {})}
        onPointerMove={(event) => setPointedId(nearest(event.clientX)?.id ?? null)}
        onPointerLeave={() => setPointedId(null)}
        onBlur={() => setPointedId(null)}
        onClick={(event) => {
          // Read from the click itself: a finger points at nothing before it taps.
          const entry = nearest(event.clientX);
          if (!entry) return;
          setPointedId(entry.id);
          jumpToEntry(entry.id);
        }}
        onKeyDown={(event) => {
          const from = at < 0 ? ticks.length - 1 : at;
          if (event.key === "ArrowLeft") point(from - 1);
          else if (event.key === "ArrowRight") point(from + 1);
          else if (event.key === "Home") point(0);
          else if (event.key === "End") point(ticks.length - 1);
          else if (event.key === "Enter" || event.key === " ") jumpToEntry(ticks[from]?.id ?? "");
          else return;
          event.preventDefault();
        }}
        // The newest at the right edge, under the figures: the tape runs leftwards.
        className="flex h-7 cursor-pointer items-end justify-end gap-0.5 rounded-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {ticks.map((entry) => {
          const ratio =
            entry.durationMs !== undefined && entry.durationMs >= 0 ? Math.sqrt(entry.durationMs / maxDuration) : 0.2;
          const active = entry.id === highlightedId || entry.id === pointedId;
          return (
            <span
              key={entry.id}
              data-slot="log-stream-tick"
              data-level={entry.level}
              data-active={active || undefined}
              className={cn(
                "min-w-px max-w-2 flex-1 rounded-t-[1px] transition-colors duration-fast",
                active ? "bg-foreground" : tickColorClass(entry),
              )}
              style={{ height: `${Math.round(Math.min(100, Math.max(12, ratio * 100)))}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}

export type LogStreamToolbarProps = React.ComponentProps<"div">;

function LogStreamToolbar({ className, children, ...props }: LogStreamToolbarProps) {
  const {
    visibleEntries,
    counts,
    selectedLevels,
    toggleLevel,
    resetLevels,
    query,
    setQuery,
    follow,
    setFollow,
    labels,
  } = useLogStream();

  const allSelected = selectedLevels.size === 0;

  return (
    <div
      data-slot="log-stream-toolbar"
      className={cn("flex flex-wrap items-center justify-between gap-2 border-line border-b px-2 py-1.5", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by log level">
        <button
          type="button"
          aria-pressed={allSelected}
          onClick={resetLevels}
          data-slot="log-stream-level-pill"
          className={PILL}
        >
          <span>{labels.allLevels}</span>
          <span className="font-mono text-2xs text-muted-foreground tabular-nums">{visibleEntries.length}</span>
        </button>

        {LEVELS.map((level) => {
          const active = selectedLevels.has(level);
          return (
            <button
              key={level}
              type="button"
              aria-pressed={active}
              onClick={() => toggleLevel(level)}
              data-slot="log-stream-level-pill"
              data-level={level}
              className={PILL}
            >
              <span aria-hidden className={cn("size-1.5 rounded-full", LEVEL_DOT_CLASSES[level])} />
              <span>{LEVEL_NAME[level]}</span>
              <span className="font-mono text-2xs text-muted-foreground tabular-nums">{counts[level]}</span>
            </button>
          );
        })}
      </div>

      <div className="flex min-w-[min(100%,14rem)] flex-1 items-center justify-end gap-1.5">
        <div className="relative flex min-w-0 max-w-64 flex-1 items-center @max-lg/log-stream:max-w-none">
          <SearchIcon className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.searchPlaceholder}
            aria-label={labels.searchPlaceholder}
            data-slot="log-stream-search"
            className="h-7 pr-6 pl-7 text-xs pointer-coarse:h-10 pointer-coarse:text-base"
          />
          {query && (
            <button
              type="button"
              aria-label={labels.clearSearch}
              onClick={() => setQuery("")}
              className={cn(
                "absolute right-1.5 inline-flex size-4 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground",
                TOUCH_HIT,
              )}
            >
              <XIcon className="size-3" />
            </button>
          )}
        </div>

        <Button
          type="button"
          size="xs"
          variant="outline"
          title={follow ? labels.pause : labels.resume}
          data-slot="log-stream-follow-toggle"
          onClick={() => setFollow(!follow)}
          className="h-7 shrink-0 gap-1.5 px-2 pointer-coarse:h-10 pointer-coarse:px-3"
        >
          {follow ? <PauseIcon className="size-3" /> : <PlayIcon className="size-3" />}
          {/* Both words hold the width: the button does not move under the pointer. */}
          <span className="grid justify-items-start *:[grid-area:1/1]">
            <span className={cn(!follow && "invisible")}>{labels.live}</span>
            <span className={cn(follow && "invisible")}>{labels.paused}</span>
          </span>
        </Button>

        {children}
      </div>
    </div>
  );
}

export interface LogStreamRowProps extends React.ComponentProps<"div"> {
  entry: LogStreamEntry;
}

function LogStreamRow({ entry, ...props }: LogStreamRowProps) {
  const {
    filteredEntries,
    query,
    expandedIds,
    toggleExpanded,
    highlightedId,
    registerRowElement,
    formatTimestamp,
    labels,
  } = useLogStream();
  return (
    <RowView
      entry={entry}
      expanded={expandedIds.has(entry.id)}
      highlighted={highlightedId === entry.id}
      lazy={filteredEntries.length > 100}
      query={query.trim()}
      time={formatTimestamp(entry.timestamp)}
      toggle={toggleExpanded}
      register={registerRowElement}
      labels={labels}
      {...props}
    />
  );
}

interface RowViewProps extends LogStreamRowProps {
  readonly expanded: boolean;
  readonly highlighted: boolean;
  /** Not laid out while away from the view: worth it on a long log only. */
  readonly lazy: boolean;
  readonly query: string;
  readonly time: string;
  readonly toggle: (id: string) => void;
  readonly register: (id: string, el: HTMLElement | null) => void;
  readonly labels: LogStreamLabels;
}

/** Memoised on what it shows: a line that arrives renders itself, not the thousand above it. */
const RowView = memo(function RowView({
  entry,
  expanded,
  highlighted,
  lazy,
  query,
  time,
  toggle,
  register,
  labels,
  className,
  style,
  ...props
}: RowViewProps) {
  const m = useMotionPreset();
  const { copied, copy } = useCopy();
  const payload = entry.metadata && Object.keys(entry.metadata).length > 0 ? entry.metadata : entry;
  const rowRef = useCallback((node: HTMLDivElement | null) => register(entry.id, node), [entry.id, register]);

  return (
    <div
      ref={rowRef}
      data-slot="log-stream-row"
      data-entry-id={entry.id}
      data-level={entry.level}
      data-expanded={expanded || undefined}
      data-highlighted={highlighted || undefined}
      style={style}
      className={cn(
        "relative transition-colors duration-fast",
        // The height a line has before it is laid out: the message goes under the rest in a narrow box.
        lazy &&
          "[content-visibility:auto] [contain-intrinsic-height:auto_39px] @lg/log-stream:[contain-intrinsic-height:auto_28px]",
        LEVEL_ROW_CLASSES[entry.level],
        highlighted && "bg-accent",
        className,
      )}
      {...props}
    >
      <div className="group relative flex min-h-7 min-w-0 flex-wrap items-center gap-x-3 px-3 py-1 font-mono text-xs hover:bg-foreground/4 @lg/log-stream:flex-nowrap">
        {/* The whole line opens it: this button covers the row, under the copy button. */}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${expanded ? labels.collapseRow : labels.expandRow}: ${entry.message}`}
          onClick={() => toggle(entry.id)}
          className="absolute inset-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        />
        <span className="shrink-0 text-2xs text-subtle-foreground tabular-nums">{time}</span>
        <span
          data-slot="log-stream-level-badge"
          className={cn("w-9 shrink-0 text-2xs font-medium", LEVEL_TEXT[entry.level])}
        >
          {LEVEL_NAME[entry.level]}
        </span>
        {entry.service ? (
          // Narrow rows: a zero basis keeps the first line from wrapping; the name is cut instead.
          <span
            data-slot="log-stream-service"
            title={entry.service}
            className="min-w-0 grow basis-0 truncate text-2xs text-muted-foreground @lg/log-stream:w-24 @lg/log-stream:shrink-0 @lg/log-stream:grow-0 @lg/log-stream:basis-auto"
          >
            <HighlightedText text={entry.service} query={query} />
          </span>
        ) : null}
        <span
          data-slot="log-stream-message"
          className={cn(
            "order-last min-w-0 basis-full text-foreground @lg/log-stream:order-none @lg/log-stream:flex-1 @lg/log-stream:basis-0",
            expanded ? "whitespace-pre-wrap wrap-anywhere" : "truncate",
          )}
        >
          <MessageText message={entry.message} query={query} />
        </span>
        {entry.statusCode !== undefined ? (
          <span
            data-slot="log-stream-status"
            className={cn(
              "ml-auto shrink-0 text-2xs tabular-nums @lg/log-stream:ml-0",
              statusCodeTone(entry.statusCode),
            )}
          >
            {entry.statusCode}
          </span>
        ) : null}
        {entry.durationMs !== undefined ? (
          <span
            className={cn(
              "shrink-0 text-right text-2xs tabular-nums @lg/log-stream:w-11",
              entry.statusCode === undefined && "ml-auto @lg/log-stream:ml-0",
              durationTone(entry.durationMs),
            )}
          >
            {formatLogDuration(entry.durationMs)}
          </span>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={copied ? labels.copiedJson : labels.copyJson}
          title={copied ? labels.copiedJson : labels.copyJson}
          data-slot="log-stream-copy-row"
          onClick={() => void copy(JSON.stringify(entry, null, 2))}
          className={cn(
            "absolute top-0.5 right-1.5 border-line bg-surface-raised text-muted-foreground opacity-0 transition-opacity duration-fast hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100",
            (expanded || copied) && "opacity-100",
          )}
        >
          {copied ? <CheckIcon className="size-3 text-success" /> : <CopyIcon className="size-3" />}
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            key="metadata-drawer"
            data-slot="log-stream-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={m.transition.fast}
            className="overflow-hidden"
          >
            <pre className="m-0 whitespace-pre-wrap wrap-anywhere px-3 pt-0.5 pb-2.5 font-mono text-2xs text-foreground leading-relaxed @lg/log-stream:pl-[8.625rem]">
              <JsonValue value={payload} />
            </pre>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
});

export type LogStreamListProps = React.ComponentProps<"div">;

function LogStreamList({ className, ...props }: LogStreamListProps) {
  const { visibleEntries, filteredEntries, follow, setFollow, bufferedCount, listViewportRef, labels } = useLogStream();
  const m = useMotionPreset();
  const programmaticRef = useRef(false);

  // Auto-follow newest entry at bottom when live. The lines that come into view may be taller than the height
  // they were given before being laid out: the end moves, so go on until it holds still. Again when the box
  // changes size (a tab that opens, a phone that turns).
  // biome-ignore lint/correctness/useExhaustiveDependencies: new entries are the trigger
  useEffect(() => {
    const el = listViewportRef.current;
    if (!follow || !el) return;
    let frame = 0;
    const pin = () => {
      cancelAnimationFrame(frame);
      programmaticRef.current = true;
      let end = -1;
      let frames = 0;
      const step = () => {
        const moved = el.scrollHeight !== end;
        end = el.scrollHeight;
        el.scrollTop = end;
        frames += 1;
        if ((moved || frames < 3) && frames < 30) frame = requestAnimationFrame(step);
        else programmaticRef.current = false;
      };
      step();
    };
    pin();
    const observer = new ResizeObserver(pin);
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      programmaticRef.current = false;
    };
  }, [follow, filteredEntries, listViewportRef]);

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (event.deltaY < 0 && follow) {
      setFollow(false);
    }
  };

  const handleScroll = () => {
    const el = listViewportRef.current;
    if (!el || programmaticRef.current) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distance > 32 && follow) {
      setFollow(false);
    }
  };

  return (
    <div className={cn("relative min-h-0 flex-1", className)}>
      <div
        ref={listViewportRef}
        role="log"
        aria-live={follow ? "polite" : "off"}
        data-slot="log-stream-list"
        // The keyboard scrolls it: the arrow keys need it to take focus.
        {...{ tabIndex: 0 }}
        onWheel={handleWheel}
        onScroll={handleScroll}
        className="h-full overflow-y-auto overflow-x-hidden overscroll-contain outline-none py-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        {...props}
      >
        {visibleEntries.length === 0 ? (
          <div className="flex h-full min-h-24 items-center justify-center px-4 py-6 text-muted-foreground text-xs">
            {labels.empty}
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="flex h-full min-h-24 items-center justify-center px-4 py-6 text-muted-foreground text-xs">
            {labels.noMatches}
          </div>
        ) : (
          filteredEntries.map((entry) => <LogStreamRow key={entry.id} entry={entry} />)
        )}
      </div>

      <AnimatePresence>
        {!follow && bufferedCount > 0 && (
          <motion.div
            key="buffered-pill"
            initial={{ opacity: 0, y: m.distance * 0.8, scale: m.scaleEnter }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: m.distance * 0.5, scale: m.scaleEnter }}
            transition={m.transition.base}
            className="pointer-events-none absolute right-0 bottom-3 left-0 z-10 flex justify-center"
          >
            <Button
              type="button"
              size="xs"
              variant="default"
              data-slot="log-stream-buffered-pill"
              onClick={() => setFollow(true)}
              className="pointer-events-auto h-7 gap-1.5 rounded-pill px-3 shadow-floating"
            >
              <span>{labels.buffered(bufferedCount)}</span>
              <ArrowDownIcon className="size-3" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { LogStream, LogStreamList, LogStreamRow, LogStreamTickTape, LogStreamToolbar };
