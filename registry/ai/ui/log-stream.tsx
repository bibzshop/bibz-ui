"use client";

/**
 * Log stream — a real-time structured log viewer with a top latency tick-tape spark
 * strip, level filter pills with counts, full-text search with match highlights,
 * live pause/follow buffering, and expandable inline JSON metadata drawers with
 * one-click row JSON copy. Distinct from `log-view` (raw ANSI terminal streams).
 * Levels, HTTP methods, status codes and services are tinted with theme roles; error and warning
 * rows carry a coloured edge. Narrow containers fold each row on two lines. `effect` sets the
 * surface material (inherits the global effect).
 * Parts: `LogStream`, `LogStreamTickTape`, `LogStreamToolbar`, `LogStreamList`,
 * `LogStreamRow`, `useLogStream`.
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { useCopy } from "@/registry/base/ui/copy-button";
import { Input } from "@/registry/base/ui/input";
import {
  ActivityIcon,
  ArrowDownIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  XIcon,
} from "@/registry/core/lib/icons";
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
  readonly tickTapeLabel: string;
  readonly empty: string;
  readonly noMatches: string;
}

const defaultLabels: LogStreamLabels = {
  region: "Structured log stream",
  searchPlaceholder: "Filter message, service, metadata…",
  clearSearch: "Clear search",
  allLevels: "All",
  live: "Live",
  paused: "Paused",
  pause: "Pause live stream",
  resume: "Resume live stream",
  buffered: (count) => `+${count} buffered`,
  copyJson: "Copy row JSON",
  copiedJson: "Copied",
  expandRow: "Expand log details",
  collapseRow: "Collapse log details",
  tickTapeLabel: "Latency tick tape",
  empty: "Waiting for structured log events…",
  noMatches: "No log entries match the active filters.",
};

const LEVELS: readonly LogStreamLevel[] = ["debug", "info", "warn", "error"];

const LEVEL_SHORT: Record<LogStreamLevel, string> = {
  debug: "DBG",
  info: "INF",
  warn: "WRN",
  error: "ERR",
};

const LEVEL_BADGE_CLASSES: Record<LogStreamLevel, string> = {
  debug: "border-line bg-muted/70 text-muted-foreground",
  info: "border-info/25 bg-info/12 text-info",
  warn: "border-warning/35 bg-warning/20 text-warning-ink",
  error: "border-destructive/30 bg-destructive/15 text-destructive",
};

const LEVEL_PILL_ACTIVE: Record<LogStreamLevel, string> = {
  debug: "border-line-strong bg-muted text-foreground",
  info: "border-info/35 bg-info/15 text-info",
  warn: "border-warning/40 bg-warning/20 text-warning-ink",
  error: "border-destructive/35 bg-destructive/15 text-destructive",
};

const LEVEL_DOT_CLASSES: Record<LogStreamLevel, string> = {
  debug: "bg-muted-foreground/60",
  info: "bg-info",
  warn: "bg-warning",
  error: "bg-destructive",
};

const LEVEL_ROW_CLASSES: Record<LogStreamLevel, string> = {
  debug: "",
  info: "",
  warn: "bg-warning/[0.06] shadow-[inset_2px_0_0_var(--color-warning)]",
  error: "bg-destructive/[0.06] shadow-[inset_2px_0_0_var(--color-destructive)]",
};

/** A stable series colour per service name, for its dot. */
const SERVICE_DOTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"] as const;
function serviceDot(service: string): string {
  let hash = 0;
  for (let i = 0; i < service.length; i++) hash = (hash * 31 + service.charCodeAt(i)) | 0;
  return SERVICE_DOTS[Math.abs(hash) % SERVICE_DOTS.length] ?? "bg-chart-1";
}

const HTTP_METHOD_TONE: Record<string, string> = {
  GET: "text-info",
  HEAD: "text-info",
  POST: "text-success",
  PUT: "text-warning-ink",
  PATCH: "text-warning-ink",
  DELETE: "text-destructive",
};
const HTTP_METHOD = /^(GET|HEAD|POST|PUT|PATCH|DELETE)\s/;

/** Pill and touch sizing shared by the toolbar's controls. */
const PILL =
  "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-pill border px-2 text-[11px] font-medium transition-colors duration-fast pointer-coarse:h-11 pointer-coarse:px-3";
const TOUCH_HIT =
  "relative pointer-coarse:after:absolute pointer-coarse:after:-inset-3 pointer-coarse:after:content-['']";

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
  if (statusCode >= 500) return "text-destructive border-destructive/30 bg-destructive/10";
  if (statusCode >= 400) return "text-warning-ink border-warning/35 bg-warning/15";
  if (statusCode >= 300) return "text-info border-info/25 bg-info/10";
  return "text-success border-success/25 bg-success/10";
}

function durationTone(durationMs: number): string {
  if (durationMs >= 1000) return "text-destructive";
  if (durationMs >= 300) return "text-warning-ink";
  return "text-muted-foreground";
}

function tickColorClass(entry: LogStreamEntry): string {
  if (entry.level === "error" || (entry.statusCode !== undefined && entry.statusCode >= 500)) {
    return "bg-destructive";
  }
  if (entry.level === "warn" || (entry.statusCode !== undefined && entry.statusCode >= 400)) {
    return "bg-warning";
  }
  if (entry.level === "debug") return "bg-muted-foreground/40";
  return "bg-info/75";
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
      <span data-slot="log-stream-method" className={cn("font-semibold", HTTP_METHOD_TONE[method])}>
        <HighlightedText text={method} query={query} />
      </span>
      <HighlightedText text={message.slice(method.length)} query={query} />
    </>
  );
}

/** Lightweight token-colored JSON viewer (zero external parser deps). */
function JsonValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null) return <span className="text-chart-1">null</span>;
  if (typeof value === "boolean") return <span className="text-chart-1">{String(value)}</span>;
  if (typeof value === "number") return <span className="text-warning-ink">{String(value)}</span>;
  if (typeof value === "string") return <span className="text-success">&quot;{value}&quot;</span>;

  const indent = "  ".repeat(depth);
  const childIndent = "  ".repeat(depth + 1);

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-subtle-foreground">[]</span>;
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
            <span className="text-info">&quot;{k}&quot;</span>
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
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const ticks = useMemo(
    () =>
      filteredEntries.length > maxTicks ? filteredEntries.slice(filteredEntries.length - maxTicks) : filteredEntries,
    [filteredEntries, maxTicks],
  );

  const durations = useMemo(
    () => ticks.map((e) => e.durationMs).filter((d): d is number => typeof d === "number" && Number.isFinite(d)),
    [ticks],
  );
  const maxDuration = useMemo(() => Math.max(1, ...durations), [durations]);
  const p95Duration = useMemo(() => percentile(durations, 95), [durations]);
  const hovered = hoveredId ? (ticks.find((t) => t.id === hoveredId) ?? null) : null;

  return (
    <div
      data-slot="log-stream-tick-tape"
      role="region"
      aria-label={labels.tickTapeLabel}
      onMouseLeave={() => setHoveredId(null)}
      className={cn(
        "flex flex-col gap-1.5 border-line border-b bg-surface-raised/60 surface-raised px-3 py-2",
        className,
      )}
      {...props}
    >
      <div className="flex min-h-4 items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex min-w-0 items-center gap-2 truncate font-mono">
          <ActivityIcon className="size-3 shrink-0 text-info" />
          {hovered ? (
            <span className="truncate text-foreground">
              <span className="text-subtle-foreground">{formatTimestamp(hovered.timestamp)}</span>
              {hovered.service ? <span className="ml-1.5 text-muted-foreground">{hovered.service}</span> : null}
              {hovered.durationMs !== undefined ? (
                <span className={cn("ml-1.5 tabular-nums", durationTone(hovered.durationMs))}>
                  {formatLogDuration(hovered.durationMs)}
                </span>
              ) : null}
              <span className="ml-1.5 text-muted-foreground">{hovered.message}</span>
            </span>
          ) : (
            <span className="flex items-center gap-2 tabular-nums">
              <span className="font-sans font-medium text-foreground">Latency tape</span>
              {durations.length > 0 && (
                <>
                  <span>p95 {formatLogDuration(p95Duration)}</span>
                  <span className="text-subtle-foreground">·</span>
                  <span>max {formatLogDuration(maxDuration)}</span>
                </>
              )}
            </span>
          )}
        </div>
        <span className="shrink-0 font-mono text-[10px] text-subtle-foreground tabular-nums">
          {ticks.length} {ticks.length === 1 ? "event" : "events"}
        </span>
      </div>

      <div className="flex h-7 items-end gap-[2px] overflow-hidden rounded-sm bg-surface-sunken surface-sunken px-1.5 py-1">
        {ticks.length === 0 ? (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-subtle-foreground">—</div>
        ) : (
          ticks.map((entry) => {
            const ratio =
              entry.durationMs !== undefined && entry.durationMs >= 0
                ? Math.sqrt(entry.durationMs / maxDuration)
                : 0.28;
            const heightPct = Math.round(Math.min(100, Math.max(20, ratio * 100)));
            const isHighlighted = entry.id === highlightedId || entry.id === hoveredId;
            return (
              <button
                key={entry.id}
                type="button"
                data-slot="log-stream-tick"
                data-level={entry.level}
                data-active={isHighlighted || undefined}
                aria-label={`${entry.level} ${entry.service ?? ""} ${entry.durationMs !== undefined ? formatLogDuration(entry.durationMs) : ""}: ${entry.message}`}
                onMouseEnter={() => setHoveredId(entry.id)}
                onFocus={() => setHoveredId(entry.id)}
                onBlur={() => setHoveredId((curr) => (curr === entry.id ? null : curr))}
                onClick={() => jumpToEntry(entry.id)}
                className="group relative flex h-full min-w-[3px] flex-1 max-w-2 cursor-pointer items-end justify-center outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "w-full rounded-t-[1px] transition-[opacity,transform,height] duration-fast ease-standard",
                    tickColorClass(entry),
                    isHighlighted ? "opacity-100 scale-x-125" : "opacity-75 group-hover:opacity-100",
                  )}
                  style={{ height: `${heightPct}%` }}
                />
              </button>
            );
          })
        )}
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
    bufferedCount,
    labels,
  } = useLogStream();

  const allSelected = selectedLevels.size === 0;

  return (
    <div
      data-slot="log-stream-toolbar"
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border-line border-b bg-surface-base surface-base px-3 py-2",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by log level">
        <button
          type="button"
          aria-pressed={allSelected}
          onClick={resetLevels}
          data-slot="log-stream-level-pill"
          className={cn(
            PILL,
            allSelected
              ? "border-line-strong bg-accent text-accent-foreground"
              : "border-line bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          )}
        >
          <span>{labels.allLevels}</span>
          <span className="font-mono text-[10px] opacity-75 tabular-nums">{visibleEntries.length}</span>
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
              className={cn(
                PILL,
                active
                  ? LEVEL_PILL_ACTIVE[level]
                  : "border-line bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <span aria-hidden className={cn("size-1.5 rounded-full", LEVEL_DOT_CLASSES[level])} />
              <span className="uppercase">{LEVEL_SHORT[level]}</span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">{counts[level]}</span>
            </button>
          );
        })}
      </div>

      <div className="flex min-w-[min(100%,15rem)] flex-1 items-center justify-end gap-1.5">
        <div className="relative flex min-w-0 max-w-64 flex-1 items-center @max-lg/log-stream:max-w-none">
          <SearchIcon className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.searchPlaceholder}
            aria-label={labels.searchPlaceholder}
            data-slot="log-stream-search"
            className="h-7 pr-6 pl-7 text-xs pointer-coarse:h-11 pointer-coarse:text-base"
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
          variant={follow ? "outline" : "secondary"}
          aria-pressed={follow}
          aria-label={follow ? labels.pause : labels.resume}
          title={follow ? labels.pause : labels.resume}
          data-slot="log-stream-follow-toggle"
          onClick={() => setFollow(!follow)}
          className="h-7 shrink-0 gap-1.5 rounded-pill px-2.5 pointer-coarse:h-11 pointer-coarse:px-3.5"
        >
          {follow ? (
            <>
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-success animate-pulse motion-reduced:animate-none"
              />
              <span>{labels.live}</span>
              <PauseIcon className="size-3 text-muted-foreground" />
            </>
          ) : (
            <>
              <PlayIcon className="size-3 text-foreground" />
              <span>{labels.paused}</span>
              {bufferedCount > 0 && (
                <Badge variant="default" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
                  +{bufferedCount}
                </Badge>
              )}
            </>
          )}
        </Button>

        {children}
      </div>
    </div>
  );
}

export interface LogStreamRowProps extends React.ComponentProps<"div"> {
  entry: LogStreamEntry;
}

function LogStreamRow({ entry, className, ...props }: LogStreamRowProps) {
  const { query, expandedIds, toggleExpanded, highlightedId, registerRowElement, formatTimestamp, labels } =
    useLogStream();
  const m = useMotionPreset();
  const { copied, copy } = useCopy();

  const isExpanded = expandedIds.has(entry.id);
  const isHighlighted = highlightedId === entry.id;
  const serialized = useMemo(() => JSON.stringify(entry, null, 2), [entry]);
  const drawerPayload = useMemo(
    () => (entry.metadata && Object.keys(entry.metadata).length > 0 ? entry.metadata : entry),
    [entry],
  );

  const rowRef = useCallback(
    (node: HTMLDivElement | null) => {
      registerRowElement(entry.id, node);
    },
    [entry.id, registerRowElement],
  );

  return (
    <div
      ref={rowRef}
      data-slot="log-stream-row"
      data-entry-id={entry.id}
      data-level={entry.level}
      data-expanded={isExpanded || undefined}
      data-highlighted={isHighlighted || undefined}
      className={cn(
        "border-line-subtle border-b transition-colors duration-fast",
        isHighlighted && "bg-primary/8 ring-1 ring-primary/35 ring-inset",
        !isHighlighted && LEVEL_ROW_CLASSES[entry.level],
        className,
      )}
      {...props}
    >
      <div className="group flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-1.5 font-mono text-xs hover:bg-muted/40 @lg/log-stream:flex-nowrap">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? labels.collapseRow : labels.expandRow}
          onClick={() => toggleExpanded(entry.id)}
          className={cn(
            "inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground",
            TOUCH_HIT,
          )}
        >
          <ChevronRightIcon
            className={cn("size-3 transition-transform duration-fast ease-standard", isExpanded && "rotate-90")}
          />
        </button>

        <span className="shrink-0 text-[11px] text-subtle-foreground tabular-nums">
          {formatTimestamp(entry.timestamp)}
        </span>

        <span
          data-slot="log-stream-level-badge"
          className={cn(
            "inline-flex w-9 shrink-0 items-center justify-center rounded-sm border px-1 py-0.5 text-[10px] font-semibold leading-none tracking-tight",
            LEVEL_BADGE_CLASSES[entry.level],
          )}
        >
          {LEVEL_SHORT[entry.level]}
        </span>

        {entry.service && (
          // Narrow rows: a zero basis keeps the first line from wrapping; the chip truncates instead.
          <span className="flex min-w-0 grow basis-0 @lg/log-stream:max-w-28 @lg/log-stream:shrink-0 @lg/log-stream:grow-0 @lg/log-stream:basis-auto">
            <span
              data-slot="log-stream-service"
              className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-sm bg-muted/70 px-1.5 py-0.5 text-[11px] text-muted-foreground"
            >
              <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", serviceDot(entry.service))} />
              <span className="truncate">
                <HighlightedText text={entry.service} query={query.trim()} />
              </span>
            </span>
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleExpanded(entry.id)}
          className={cn(
            "order-last min-w-0 basis-full cursor-pointer pl-6 text-left text-foreground outline-none",
            "@lg/log-stream:order-none @lg/log-stream:flex-1 @lg/log-stream:basis-0 @lg/log-stream:pl-0",
            isExpanded ? "whitespace-pre-wrap break-words" : "truncate",
          )}
        >
          <MessageText message={entry.message} query={query.trim()} />
        </button>

        {entry.statusCode !== undefined && (
          <span
            className={cn(
              "ml-auto shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] font-medium leading-none tabular-nums @lg/log-stream:ml-0",
              statusCodeTone(entry.statusCode),
            )}
          >
            {entry.statusCode}
          </span>
        )}

        {entry.durationMs !== undefined && (
          <span
            className={cn(
              "shrink-0 text-right text-[11px] tabular-nums @lg/log-stream:w-14",
              entry.statusCode === undefined && "ml-auto @lg/log-stream:ml-0",
              durationTone(entry.durationMs),
            )}
          >
            {formatLogDuration(entry.durationMs)}
          </span>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={copied ? labels.copiedJson : labels.copyJson}
          title={copied ? labels.copiedJson : labels.copyJson}
          data-slot="log-stream-copy-row"
          onClick={() => void copy(serialized)}
          className={cn(
            "size-5 shrink-0 text-muted-foreground opacity-70 hover:text-foreground hover:opacity-100 pointer-coarse:opacity-100",
            TOUCH_HIT,
          )}
        >
          {copied ? <CheckIcon className="size-3 text-success" /> : <CopyIcon className="size-3" />}
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="metadata-drawer"
            data-slot="log-stream-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={m.transition.fast}
            className="overflow-hidden border-line-subtle border-t bg-surface-sunken surface-sunken"
          >
            <div className="flex items-center justify-between gap-2 border-line-subtle border-b px-3 py-1 text-[11px] text-muted-foreground">
              <span className="font-mono">
                {entry.metadata && Object.keys(entry.metadata).length > 0 ? "metadata" : "entry"} · id={entry.id}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => void copy(serialized)}
                className="h-5 gap-1 px-1.5 text-[11px] text-muted-foreground hover:text-foreground"
              >
                {copied ? <CheckIcon className="size-3 text-success" /> : <CopyIcon className="size-3" />}
                <span>{copied ? labels.copiedJson : labels.copyJson}</span>
              </Button>
            </div>
            <pre className="m-0 overflow-x-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground">
              <JsonValue value={drawerPayload} />
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export type LogStreamListProps = React.ComponentProps<"div">;

function LogStreamList({ className, ...props }: LogStreamListProps) {
  const { visibleEntries, filteredEntries, follow, setFollow, bufferedCount, listViewportRef, labels } = useLogStream();
  const m = useMotionPreset();
  const programmaticRef = useRef(false);

  // Auto-follow newest entry at bottom when live
  useEffect(() => {
    if (!follow || filteredEntries.length === 0) return;
    const el = listViewportRef.current;
    if (!el) return;
    programmaticRef.current = true;
    el.scrollTop = el.scrollHeight;
    requestAnimationFrame(() => {
      programmaticRef.current = false;
    });
  }, [follow, filteredEntries.length, listViewportRef]);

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
        onWheel={handleWheel}
        onScroll={handleScroll}
        className="h-full overflow-y-auto overflow-x-hidden overscroll-contain outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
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
            transition={m.spring.snappy}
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
