"use client";

/**
 * Log view — a terminal-like output panel without a terminal emulator: monospace lines with basic
 * ANSI colours mapped to theme roles, virtualised (thousands of lines stay smooth), following the
 * end as lines arrive and pausing when the person scrolls up (a "jump to bottom" button then says
 * how many lines came in), search with highlighted matches, copy, and a wrap toggle.
 * The look of the search bar and the status bar follow Maestro's terminal
 * (`apps/web/src/features/terminals/terminal-search.tsx`, `status-bar.tsx`).
 *
 *   <LogView lines={output}>
 *     <LogViewToolbar><LogViewSearch /><LogViewWrapToggle /><LogViewCopyButton /></LogViewToolbar>
 *     <LogViewContent className="h-80" />
 *     <LogViewStatusBar>…</LogViewStatusBar>
 *   </LogView>
 *
 * Props: `lines` (strings, may hold ANSI codes) or `text`, `follow` / `defaultFollow` /
 * `onFollowChange`, `wrap` / `defaultWrap` / `onWrapChange`, `query` / `defaultQuery` /
 * `onQueryChange`, `lineNumbers`, `labels`, `effect` (the surface material; inherits the global
 * effect). Lines holding red (error) or yellow (warning) output get a tinted edge. Without
 * children it renders a toolbar and the content.
 * Parts: LogViewToolbar, LogViewSearch (log-view-search.tsx), LogViewWrapToggle, LogViewCopyButton,
 * LogViewContent, LogViewJumpButton, LogViewStatusBar, LogViewStatusItem, LogViewElapsed
 * (log-view-status.tsx).
 */
import { useVirtualizer } from "@tanstack/react-virtual";
import type * as React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { type AnsiColor, type AnsiSegment, type AnsiStyle, parseAnsi, stripAnsi } from "@/registry/ai/ui/log-view/ansi";
import { Button } from "@/registry/base/ui/button";
import { useCopy } from "@/registry/base/ui/copy-button";
import { ArrowDownToLineIcon, CheckIcon, CopyIcon, WrapTextIcon } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export interface LogViewLabels {
  region: string;
  search: string;
  previous: string;
  next: string;
  close: string;
  noMatch: string;
  matches: (index: number, count: number) => string;
  wrap: string;
  copy: string;
  copied: string;
  jump: string;
  newLines: (n: number) => string;
  empty: string;
}

const defaultLabels: LogViewLabels = {
  region: "Output",
  search: "Search the output",
  previous: "Previous match",
  next: "Next match",
  close: "Close search",
  noMatch: "No match",
  matches: (index, count) => `${index} / ${count}`,
  wrap: "Wrap long lines",
  copy: "Copy the output",
  copied: "Copied",
  jump: "Jump to latest",
  newLines: (n) => `${n} new line${n === 1 ? "" : "s"}`,
  empty: "No output yet.",
};

const FG: Record<AnsiColor, string> = {
  black: "text-muted-foreground",
  red: "text-destructive",
  green: "text-success",
  yellow: "text-warning-ink",
  blue: "text-info",
  // Chart colours are drawn to be seen, not read: pulled to the text colour they clear 4.5:1.
  magenta: "text-[color-mix(in_oklab,var(--chart-1)_50%,var(--foreground))]",
  cyan: "text-[color-mix(in_oklab,var(--chart-2)_50%,var(--foreground))]",
  white: "text-foreground",
};
const BG: Record<AnsiColor, string> = {
  black: "bg-foreground/15",
  red: "bg-destructive/20",
  green: "bg-success/20",
  yellow: "bg-warning/25",
  blue: "bg-info/20",
  magenta: "bg-chart-1/20",
  cyan: "bg-chart-2/20",
  white: "bg-muted",
};

type LineTone = "error" | "warn" | undefined;

interface ParsedLine {
  segments: AnsiSegment[];
  plain: string;
  tone: LineTone;
}

const toneOf = (segments: readonly AnsiSegment[]): LineTone =>
  segments.some((s) => s.fg === "red" && s.text.trim() !== "")
    ? "error"
    : segments.some((s) => s.fg === "yellow" && s.text.trim() !== "")
      ? "warn"
      : undefined;

const LINE_TONE: Record<NonNullable<LineTone>, string> = {
  error: "bg-destructive/8 shadow-[inset_2px_0_0_var(--color-destructive)]",
  warn: "bg-warning/10 shadow-[inset_2px_0_0_var(--color-warning)]",
};

/** Gives a 24px icon button a 40px target on touch screens without changing its look. */
const TOUCH_HIT = "relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2";

interface LogViewContextValue {
  lines: readonly ParsedLine[];
  follow: boolean;
  setFollow: (follow: boolean) => void;
  wrap: boolean;
  setWrap: (wrap: boolean) => void;
  query: string;
  setQuery: (query: string) => void;
  matches: readonly number[];
  activeMatch: number;
  setActiveMatch: (index: number) => void;
  lineNumbers: boolean;
  labels: LogViewLabels;
  /** Lines that arrived while not following. */
  unseen: number;
  /** Set by LogViewContent: scroll to a line, or to the end. */
  scrollRef: React.RefObject<{ toLine: (index: number) => void; toEnd: () => void } | null>;
}

const LogViewContext = createContext<LogViewContextValue | null>(null);

export function useLogView() {
  const ctx = useContext(LogViewContext);
  if (!ctx) throw new Error("LogView parts must be used inside <LogView>.");
  return ctx;
}

function useControllable<T>(value: T | undefined, defaultValue: T, onChange: ((v: T) => void) | undefined) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const set = useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

export interface LogViewProps extends React.ComponentProps<"div"> {
  lines?: readonly string[];
  /** The output as one string; split on newlines. */
  text?: string;
  follow?: boolean;
  defaultFollow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  wrap?: boolean;
  defaultWrap?: boolean;
  onWrapChange?: (wrap: boolean) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  lineNumbers?: boolean;
  labels?: Partial<LogViewLabels>;
  /** Surface material; inherits the global `data-effect` when omitted. */
  effect?: EffectProp;
  asChild?: boolean;
}

function LogView({
  lines: linesProp,
  text,
  follow: followProp,
  defaultFollow = true,
  onFollowChange,
  wrap: wrapProp,
  defaultWrap = false,
  onWrapChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  lineNumbers = false,
  labels: labelsProp,
  effect,
  asChild = false,
  className,
  children,
  ...props
}: LogViewProps) {
  const labels = useMemo(() => ({ ...defaultLabels, ...labelsProp }), [labelsProp]);
  const fx = useActiveEffect(effect);
  const raw = useMemo(
    () => linesProp ?? (text === undefined || text === "" ? [] : text.replace(/\r\n?/g, "\n").split("\n")),
    [linesProp, text],
  );
  // Parsed lines are cached by position: appending lines parses only the new ones.
  const cache = useRef<{ raw: string; carryIn: string; parsed: ParsedLine; carryOut: AnsiStyle }[]>([]);
  const lines = useMemo(() => {
    const out: ParsedLine[] = [];
    let carry: AnsiStyle = {};
    for (let i = 0; i < raw.length; i++) {
      const line = raw[i] ?? "";
      const carryIn = JSON.stringify(carry);
      const hit = cache.current[i];
      if (hit && hit.raw === line && hit.carryIn === carryIn) {
        out.push(hit.parsed);
        carry = hit.carryOut;
        continue;
      }
      const { segments, style } = parseAnsi(line, carry);
      const parsed = { segments, plain: stripAnsi(line), tone: toneOf(segments) };
      cache.current[i] = { raw: line, carryIn, parsed, carryOut: style };
      out.push(parsed);
      carry = style;
    }
    cache.current.length = raw.length;
    return out;
  }, [raw]);

  const [follow, setFollow] = useControllable(followProp, defaultFollow, onFollowChange);
  const [wrap, setWrap] = useControllable(wrapProp, defaultWrap, onWrapChange);
  const [query, setQuery] = useControllable(queryProp, defaultQuery, onQueryChange);
  const [activeMatch, setActiveMatch] = useState(0);
  const scrollRef = useRef<{ toLine: (index: number) => void; toEnd: () => void } | null>(null);

  const matches = useMemo(() => {
    const q = query.toLowerCase();
    if (q === "") return [];
    const out: number[] = [];
    lines.forEach((line, index) => {
      if (line.plain.toLowerCase().includes(q)) out.push(index);
    });
    return out;
  }, [lines, query]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: back to the first match when the query changes.
  useEffect(() => setActiveMatch(0), [query]);

  // Lines that came in while the view was not following.
  const [seen, setSeen] = useState(lines.length);
  useEffect(() => {
    if (follow) setSeen(lines.length);
  }, [follow, lines.length]);

  const value: LogViewContextValue = {
    lines,
    follow,
    setFollow,
    wrap,
    setWrap,
    query,
    setQuery,
    matches,
    activeMatch: Math.min(activeMatch, Math.max(0, matches.length - 1)),
    setActiveMatch,
    lineNumbers,
    labels,
    unseen: follow ? 0 : Math.max(0, lines.length - seen),
    scrollRef,
  };
  const Comp = asChild ? Slot : "div";
  return (
    <LogViewContext.Provider value={value}>
      <Comp
        role="region"
        aria-label={labels.region}
        data-slot="log-view"
        data-follow={follow}
        data-wrap={wrap}
        {...effectProps(effect)}
        className={cn(
          "@container/log-view relative flex min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken surface-sunken text-foreground",
          effectClass(fx),
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <LogViewToolbar>
              <LogViewWrapToggle />
              <LogViewCopyButton />
            </LogViewToolbar>
            <LogViewContent className="h-72" />
          </>
        )}
      </Comp>
    </LogViewContext.Provider>
  );
}

function LogViewToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="log-view-toolbar"
      className={cn("flex min-w-0 items-center justify-end gap-1 border-line border-b px-1.5 py-1", className)}
      {...props}
    />
  );
}

function LogViewWrapToggle({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { wrap, setWrap, labels } = useLogView();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={labels.wrap}
      title={labels.wrap}
      aria-pressed={wrap}
      data-slot="log-view-wrap-toggle"
      className={cn("text-muted-foreground aria-pressed:bg-accent aria-pressed:text-foreground", TOUCH_HIT, className)}
      onClick={() => setWrap(!wrap)}
      {...props}
    >
      <WrapTextIcon />
    </Button>
  );
}

function LogViewCopyButton({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { lines, labels } = useLogView();
  const { copied, copy } = useCopy();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? labels.copied : labels.copy}
      title={copied ? labels.copied : labels.copy}
      data-slot="log-view-copy-button"
      className={cn("text-muted-foreground", TOUCH_HIT, className)}
      onClick={() => void copy(lines.map((l) => l.plain).join("\n"))}
      {...props}
    >
      {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
    </Button>
  );
}

function Highlighted({ text, query, active }: { text: string; query: string; active: boolean }) {
  if (query === "") return text;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (let found = lower.indexOf(q); found >= 0; found = lower.indexOf(q, at)) {
    if (found > at) parts.push(text.slice(at, found));
    parts.push(
      <mark
        key={found}
        data-active={active || undefined}
        className="rounded-[2px] bg-warning/35 text-inherit data-active:bg-warning data-active:text-warning-foreground"
      >
        {text.slice(found, found + q.length)}
      </mark>,
    );
    at = found + q.length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

function Line({ line, query, active }: { line: ParsedLine; query: string; active: boolean }) {
  if (line.plain === "") return "​";
  return line.segments.map((segment, index) => (
    <span
      key={index}
      className={cn(
        segment.fg && FG[segment.fg],
        segment.bg && BG[segment.bg],
        segment.bold && "font-semibold",
        segment.dim && !segment.fg && "text-muted-foreground",
        segment.italic && "italic",
        segment.underline && "underline",
      )}
    >
      <Highlighted text={segment.text} query={query} active={active} />
    </span>
  ));
}

const AT_BOTTOM_PX = 8;

/** The scrolling, virtualised lines. Give it a height (`h-80`, `flex-1`). */
function LogViewContent({ className, children, ...props }: React.ComponentProps<"div">) {
  const { lines, follow, setFollow, wrap, query, matches, activeMatch, lineNumbers, labels, scrollRef } = useLogView();
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: lines.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 20,
    overscan: 12,
  });
  const programmatic = useRef(false);

  const toEnd = useCallback(() => {
    if (lines.length === 0) return;
    programmatic.current = true;
    virtualizer.scrollToIndex(lines.length - 1, { align: "end" });
    // Measured rows can grow the list after the first jump: land on the real end.
    requestAnimationFrame(() => {
      const el = parentRef.current;
      if (el) el.scrollTop = el.scrollHeight;
      requestAnimationFrame(() => {
        programmatic.current = false;
      });
    });
  }, [lines.length, virtualizer]);

  useEffect(() => {
    scrollRef.current = {
      toLine: (index) => {
        setFollow(false);
        programmatic.current = true;
        virtualizer.scrollToIndex(index, { align: "center" });
        requestAnimationFrame(() => {
          programmatic.current = false;
        });
      },
      toEnd: () => {
        setFollow(true);
        toEnd();
      },
    };
  }, [scrollRef, setFollow, toEnd, virtualizer]);

  // Following: stay at the end as lines arrive or the wrapping changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `wrap` changes the row heights.
  useEffect(() => {
    if (follow) toEnd();
  }, [follow, lines.length, wrap, toEnd]);

  const onScroll = () => {
    const el = parentRef.current;
    if (!el || programmatic.current) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= AT_BOTTOM_PX;
    if (atBottom !== follow) setFollow(atBottom);
  };

  const activeLine = matches[activeMatch];
  const digits = String(lines.length).length;

  return (
    <div className={cn("relative min-h-0 flex-1", className)}>
      <div
        ref={parentRef}
        data-slot="log-view-content"
        role="log"
        aria-live={follow ? "polite" : "off"}
        // The keyboard scrolls it: the arrow keys need it to take focus.
        {...{ tabIndex: 0 }}
        onScroll={onScroll}
        onWheel={(event) => {
          if (event.deltaY < 0 && follow) setFollow(false);
        }}
        className="absolute inset-0 overflow-auto overscroll-contain py-1 font-mono text-xs leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        {...props}
      >
        {lines.length === 0 ? (
          <p className="m-0 px-3 py-2 font-sans text-muted-foreground">{labels.empty}</p>
        ) : (
          <div className={cn("relative", !wrap && "min-w-max")} style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((item) => {
              const line = lines[item.index];
              if (!line) return null;
              const isActive = item.index === activeLine;
              return (
                <div
                  key={item.key}
                  ref={virtualizer.measureElement}
                  data-index={item.index}
                  data-slot="log-view-line"
                  data-match={matches.includes(item.index) || undefined}
                  data-tone={line.tone}
                  className={cn(
                    "absolute top-0 left-0 flex px-3",
                    wrap ? "w-full whitespace-pre-wrap wrap-anywhere" : "w-max min-w-full whitespace-pre",
                    line.tone && LINE_TONE[line.tone],
                    isActive && "bg-warning/20",
                  )}
                  style={{ transform: `translateY(${item.start}px)` }}
                >
                  {lineNumbers ? (
                    <span
                      aria-hidden
                      className="mr-3 shrink-0 select-none text-right text-subtle-foreground tabular-nums"
                      style={{ width: `${digits}ch` }}
                    >
                      {item.index + 1}
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <Line line={line} query={query} active={isActive} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {children ?? <LogViewJumpButton />}
    </div>
  );
}

/** Shown while not following: back to the end, with the count of lines that came in. */
function LogViewJumpButton({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { follow, unseen, labels, scrollRef, lines } = useLogView();
  if (follow || lines.length === 0) return null;
  return (
    <Button
      type="button"
      size="xs"
      variant="secondary"
      data-slot="log-view-jump-button"
      className={cn("-translate-x-1/2 absolute bottom-3 left-1/2 shadow-(--overlay-shadow)", className)}
      onClick={() => scrollRef.current?.toEnd()}
      {...props}
    >
      <ArrowDownToLineIcon />
      {unseen > 0 ? labels.newLines(unseen) : labels.jump}
    </Button>
  );
}

export { LogView, LogViewContent, LogViewCopyButton, LogViewJumpButton, LogViewToolbar, LogViewWrapToggle };
