"use client";

import type * as React from "react";
import { createContext, memo, useCallback, useContext, useMemo, useState } from "react";
import type { ThemedToken } from "shiki";

import { useOverflow } from "@/registry/ai/hooks/use-overflow";
import { CodeTokens, useHighlighted } from "@/registry/ai/lib/code-tokens";
import { resolveLanguage } from "@/registry/ai/lib/highlighter";
import {
  countLines,
  type DiffFile,
  type DiffFileStatus,
  type DiffHunk,
  type DiffLine,
  diffTexts,
  type FoldRow,
  gutterDigits,
  type SplitRow,
  type SplitSide,
  STATUS_LABELS,
  splitPath,
  splitRows,
  type UnifiedRow,
  unifiedRows,
} from "@/registry/ai/ui/diff-viewer/diff-model";
import { Button } from "@/registry/base/ui/button";
import { ChevronsUpDownIcon, Columns2Icon, Rows2Icon } from "@/registry/core/lib/icons";
/**
 * Diff viewer — a file's changes, unified or side by side: line numbers, added and removed lines in
 * the success and destructive roles, syntax highlighting through the shared highlighter, long
 * unchanged runs folded behind a "N unchanged lines" row that opens, and a header with the status,
 * the path and the +/− counts. Copied from Maestro (`apps/web/src/features/git/diff-view.tsx`,
 * `diff-panel.tsx`, `file-row.tsx`), detached from its contract, RPC and i18n.
 *
 *   <DiffViewer file={parseUnifiedDiff(patch)[0]} />
 *   <DiffViewer path="src/date.ts" oldText={before} newText={after} defaultMode="split" />
 *
 * Props: `file` (a `DiffFile`: { path, oldPath?, status?, hunks, binary?, language? }) or `oldText` +
 * `newText` + `path`; `mode` / `defaultMode` / `onModeChange` ("unified" | "split"), `context` (3
 * lines kept around a change), `wrap` (by default lines wrap in a narrow box and scroll sideways in
 * a wide one), `lineNumbers`, `highlight`, `labels`, `effect` (the surface material; inherits the
 * global effect). Without children it renders DiffViewerHeader and DiffViewerBody. A narrow box
 * keeps one column of numbers. Long diffs only lay out the lines near the view.
 * Parts: DiffViewerHeader, DiffViewerTitle, DiffViewerActions, DiffViewerModeToggle, DiffViewerBody,
 * DiffStat (`added`, `deleted`, `bar`), DiffStatusBadge (`status`).
 * The list of several files is `DiffFileList` (`diff-file-list.tsx`); the parser and the text diff
 * are in `diff-model.ts` (`parseUnifiedDiff`, `diffTexts`).
 */
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type DiffMode = "unified" | "split";

export interface DiffViewerLabels {
  unified: string;
  split: string;
  unchanged: (count: number) => string;
  binary: string;
  noChange: string;
  added: (n: number) => string;
  deleted: (n: number) => string;
}

const defaultLabels: DiffViewerLabels = {
  unified: "Unified view",
  split: "Side by side",
  unchanged: (n) => `${n} unchanged line${n === 1 ? "" : "s"}`,
  binary: "Binary file: no preview.",
  noChange: "No change.",
  added: (n) => `${n} added`,
  deleted: (n) => `${n} removed`,
};

// ── Tones ─────────────────────────────────────────────────────────────────────

const KIND_ROW = {
  add: "bg-success/10 shadow-[inset_2px_0_0_var(--color-success)]",
  del: "bg-destructive/10 shadow-[inset_2px_0_0_var(--color-destructive)]",
  context: "",
} as const;
const KIND_GUTTER = {
  add: "text-success",
  del: "text-destructive",
  context: "text-subtle-foreground",
} as const;
const KIND_MARK = { add: "+", del: "−", context: " " } as const;

const STATUS_TONE: Record<DiffFileStatus, string> = {
  A: "bg-success/12 text-success",
  M: "bg-warning/15 text-warning-ink",
  D: "bg-destructive/12 text-destructive",
  R: "bg-info/12 text-info",
  C: "bg-info/12 text-info",
  U: "bg-destructive/12 text-destructive",
};

// ── Highlighting ──────────────────────────────────────────────────────────────

type SideTokens = ReadonlyMap<number, ThemedToken[]>;

/** Highlights one side (its lines in order) and maps each line number to its tokens. */
function useSideTokens(hunks: readonly DiffHunk[], side: "old" | "new", language: string | undefined): SideTokens {
  const { text, numbers } = useMemo(() => {
    const lines: string[] = [];
    const nos: number[] = [];
    for (const hunk of hunks) {
      for (const line of hunk.lines) {
        const no = side === "old" ? line.oldNo : line.newNo;
        if (line.kind === "meta" || no === undefined) continue;
        lines.push(line.text);
        nos.push(no);
      }
    }
    return { text: lines.join("\n"), numbers: nos };
  }, [hunks, side]);
  const tokens = useHighlighted(text, language);
  return useMemo(() => new Map(numbers.map((no, index) => [no, tokens[index] ?? []])), [tokens, numbers]);
}

// ── Context ───────────────────────────────────────────────────────────────────

interface DiffViewerContextValue {
  file: DiffFile;
  mode: DiffMode;
  setMode: (mode: DiffMode) => void;
  added: number;
  deleted: number;
  context: number;
  wrap: boolean | undefined;
  lineNumbers: boolean;
  language: string | undefined;
  labels: DiffViewerLabels;
}

const DiffViewerContext = createContext<DiffViewerContextValue | null>(null);

function useDiffViewer() {
  const ctx = useContext(DiffViewerContext);
  if (!ctx) throw new Error("DiffViewer parts must be used inside <DiffViewer>.");
  return ctx;
}

export interface DiffViewerProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  file?: DiffFile;
  /** With `newText` (and `path`): diff two texts. */
  oldText?: string;
  newText?: string;
  path?: string;
  mode?: DiffMode;
  defaultMode?: DiffMode;
  onModeChange?: (mode: DiffMode) => void;
  /** Unchanged lines kept around each change; longer runs fold. */
  context?: number;
  /** Wrap long lines, or scroll sideways (`false`). By default they wrap in a narrow box only. */
  wrap?: boolean;
  lineNumbers?: boolean;
  /** Syntax highlighting (by `file.language` or the path's extension). */
  highlight?: boolean;
  labels?: Partial<DiffViewerLabels>;
  /** Surface material; inherits the global `data-effect` when omitted. */
  effect?: EffectProp;
  asChild?: boolean;
}

function languageOf(file: DiffFile): string | undefined {
  if (file.language) return file.language;
  const name = splitPath(file.path).name;
  const dot = name.lastIndexOf(".");
  return dot < 0 ? undefined : resolveLanguage(name.slice(dot + 1));
}

function DiffViewer({
  file: fileProp,
  oldText,
  newText,
  path = "",
  mode: modeProp,
  defaultMode = "unified",
  onModeChange,
  context = 3,
  wrap,
  lineNumbers = true,
  highlight = true,
  labels: labelsProp,
  effect,
  asChild = false,
  className,
  children,
  ...props
}: DiffViewerProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const fx = useActiveEffect(effect);
  const file = useMemo<DiffFile>(() => {
    if (fileProp) return fileProp;
    const status: DiffFileStatus = !oldText ? "A" : !newText ? "D" : "M";
    return { path, status, hunks: diffTexts(oldText ?? "", newText ?? "") };
  }, [fileProp, oldText, newText, path]);
  const [innerMode, setInnerMode] = useState<DiffMode>(defaultMode);
  const mode = modeProp ?? innerMode;
  const setMode = (next: DiffMode) => {
    if (modeProp === undefined) setInnerMode(next);
    onModeChange?.(next);
  };
  const { added, deleted } = useMemo(() => countLines(file.hunks), [file.hunks]);
  const value: DiffViewerContextValue = {
    file,
    mode,
    setMode,
    added,
    deleted,
    context,
    wrap,
    lineNumbers,
    language: highlight ? languageOf(file) : undefined,
    labels,
  };
  const Comp = asChild ? Slot : "div";
  return (
    <DiffViewerContext.Provider value={value}>
      <Comp
        data-slot="diff-viewer"
        data-mode={mode}
        {...effectProps(effect)}
        className={cn(
          "@container/diff flex w-full min-w-0 max-w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card text-card-foreground [--code-comment:var(--muted-foreground)]",
          effectClass(fx),
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <DiffViewerHeader />
            <DiffViewerBody />
          </>
        )}
      </Comp>
    </DiffViewerContext.Provider>
  );
}

// ── Header ────────────────────────────────────────────────────────────────────

/** The status letter in its tone. */
function DiffStatusBadge({
  status = "M",
  className,
  ...props
}: React.ComponentProps<"span"> & { status?: DiffFileStatus }) {
  return (
    <span
      data-slot="diff-status-badge"
      data-status={status}
      title={STATUS_LABELS[status]}
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-(--badge-radius) font-medium font-mono text-xs",
        STATUS_TONE[status],
        className,
      )}
      {...props}
    >
      {status}
    </span>
  );
}

/** "+12 −3", and optionally five cells shared between additions and removals. */
function DiffStat({
  added,
  deleted,
  bar = false,
  labels: labelsProp,
  className,
  ...props
}: React.ComponentProps<"span"> & {
  added: number;
  deleted: number;
  bar?: boolean;
  labels?: Pick<Partial<DiffViewerLabels>, "added" | "deleted">;
}) {
  const labels = { ...defaultLabels, ...labelsProp };
  const total = added + deleted;
  let del = total === 0 ? 0 : Math.round((deleted / total) * 5);
  if (deleted > 0 && del === 0) del = 1;
  if (added > 0 && del === 5) del = 4;
  const add = total === 0 ? 0 : 5 - del;
  return (
    <span
      data-slot="diff-stat"
      title={`${labels.added(added)}, ${labels.deleted(deleted)}`}
      className={cn("flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums", className)}
      {...props}
    >
      {added > 0 ? <span className="text-success">+{added}</span> : null}
      {deleted > 0 ? <span className="text-destructive">−{deleted}</span> : null}
      {bar ? (
        <span aria-hidden className="flex gap-px">
          {Array.from({ length: 5 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-2 rounded-[1px]",
                i < add ? "bg-success" : i < add + del ? "bg-destructive" : "bg-muted",
              )}
            />
          ))}
        </span>
      ) : null}
    </span>
  );
}

/** Status, name in bold, folder muted, the former name of a rename. */
function DiffViewerTitle({ className, ...props }: React.ComponentProps<"div">) {
  const { file } = useDiffViewer();
  const { name, dir } = splitPath(file.path);
  return (
    <div
      data-slot="diff-viewer-title"
      className={cn("flex min-w-0 flex-1 items-center gap-2", className)}
      title={file.path}
      {...props}
    >
      <DiffStatusBadge status={file.status} />
      <span
        className={cn(
          "min-w-0 truncate font-medium text-sm",
          file.status === "D" && "text-muted-foreground line-through",
        )}
      >
        {name}
      </span>
      {dir ? (
        <span className="min-w-0 shrink-[99] truncate text-muted-foreground text-xs @max-[24rem]/diff:hidden">
          {dir}
        </span>
      ) : null}
      {file.oldPath ? (
        <span className="min-w-0 truncate text-info text-xs">← {splitPath(file.oldPath).name}</span>
      ) : null}
    </div>
  );
}

function DiffViewerActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="diff-viewer-actions" className={cn("flex items-center gap-0.5", className)} {...props} />;
}

/** Switches between unified and side by side. */
function DiffViewerModeToggle({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { mode, setMode, labels } = useDiffViewer();
  const split = mode === "split";
  const label = split ? labels.unified : labels.split;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={label}
      title={label}
      data-mode={mode}
      className={cn(
        "relative text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2",
        className,
      )}
      onClick={() => setMode(split ? "unified" : "split")}
      {...props}
    >
      {split ? <Rows2Icon /> : <Columns2Icon />}
    </Button>
  );
}

/** The file's header row: title, counts and actions (the mode toggle by default). */
function DiffViewerHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { added, deleted } = useDiffViewer();
  return (
    <div
      data-slot="diff-viewer-header"
      className={cn(
        "flex min-w-0 items-center gap-2 border-line border-b py-1.5 pr-1.5 pl-3 @md/diff:gap-3",
        className,
      )}
      {...props}
    >
      <DiffViewerTitle />
      <DiffStat added={added} deleted={deleted} />
      {children ?? (
        <DiffViewerActions>
          <DiffViewerModeToggle />
        </DiffViewerActions>
      )}
    </div>
  );
}

// ── Body ──────────────────────────────────────────────────────────────────────

const GUTTER_WIDTH: Record<number, string> = { 2: "w-8", 3: "w-10", 4: "w-12", 5: "w-14" };
const gutterClass = (digits: number) => GUTTER_WIDTH[Math.min(digits, 5)] ?? "w-14";

/** How a line is drawn: the same for every row of a body. */
interface RowStyle {
  readonly digits: number;
  readonly lineNumbers: boolean;
  readonly wrap: boolean | undefined;
}

const WRAPS = "whitespace-pre-wrap wrap-anywhere";
const textWrap = (wrap: boolean | undefined) =>
  wrap === undefined
    ? "whitespace-pre @max-xl/diff:whitespace-pre-wrap @max-xl/diff:wrap-anywhere"
    : wrap
      ? WRAPS
      : "whitespace-pre";

function LineText({ text, tokens }: { text: string; tokens: ThemedToken[] | undefined }) {
  if (text === "") return "\u200b";
  return tokens?.length ? <CodeTokens tokens={tokens} /> : text;
}

function Gutter({
  no,
  digits,
  kind,
  className,
}: {
  no: number | undefined;
  digits: number;
  kind: "add" | "del" | "context";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-slot="diff-viewer-gutter"
      className={cn(
        "shrink-0 select-none pr-2 text-right tabular-nums",
        gutterClass(digits),
        KIND_GUTTER[kind],
        className,
      )}
    >
      {no ?? ""}
    </span>
  );
}

function HunkRow({ header }: { header: string }) {
  return (
    <div data-slot="diff-viewer-hunk" className="truncate bg-info/8 px-3 py-0.5 text-info">
      {header}
    </div>
  );
}

function Fold({ row, onOpen }: { row: FoldRow; onOpen: (id: string) => void }) {
  const { labels } = useDiffViewer();
  const canOpen = row.lines !== undefined;
  return (
    <button
      type="button"
      data-slot="diff-viewer-fold"
      disabled={!canOpen}
      onClick={() => onOpen(row.id)}
      className="sticky left-0 flex min-h-6 w-full items-center gap-2 bg-muted/60 px-3 text-left font-sans text-muted-foreground text-xs outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none pointer-coarse:min-h-10"
    >
      {canOpen ? <ChevronsUpDownIcon className="size-3.5" aria-hidden /> : <span aria-hidden>⋯</span>}
      {labels.unchanged(row.count)}
    </button>
  );
}

const UnifiedLine = memo(function UnifiedLine({
  line,
  tokens,
  digits,
  lineNumbers,
  wrap,
}: RowStyle & { readonly line: DiffLine; readonly tokens: ThemedToken[] | undefined }) {
  if (line.kind === "meta") return <div className="px-3 py-0.5 text-subtle-foreground italic">{line.text}</div>;
  return (
    <div data-slot="diff-viewer-line" data-kind={line.kind} className={cn("flex", KIND_ROW[line.kind])}>
      {lineNumbers ? (
        <>
          {/* A narrow box keeps one number: the line's own, the new one when it has both. */}
          <Gutter
            no={line.oldNo}
            digits={digits}
            kind={line.kind}
            className={line.kind === "del" ? undefined : "@max-xl/diff:hidden"}
          />
          <Gutter
            no={line.newNo}
            digits={digits}
            kind={line.kind}
            className={line.kind === "del" ? "@max-xl/diff:hidden" : undefined}
          />
        </>
      ) : null}
      <span className={cn("w-4 shrink-0 select-none text-center", line.kind !== "context" && KIND_GUTTER[line.kind])}>
        {KIND_MARK[line.kind]}
      </span>
      <span className={cn("min-w-0 flex-1 pr-3 pl-1", textWrap(wrap))}>
        <LineText text={line.text} tokens={tokens} />
      </span>
    </div>
  );
});

function SideCell({
  side,
  tokens,
  digits,
  lineNumbers,
  wrap,
}: RowStyle & { readonly side: SplitSide | undefined; readonly tokens: ThemedToken[] | undefined }) {
  const kind = side?.kind ?? "context";
  return (
    <div
      data-slot="diff-viewer-cell"
      data-kind={side ? kind : "empty"}
      className={cn("flex min-w-0 flex-1 basis-0", side === undefined ? "bg-muted/40" : KIND_ROW[kind])}
    >
      {lineNumbers ? <Gutter no={side?.no} digits={digits} kind={kind} /> : null}
      {/* The other side sits right beside it: a line cut short would hide the change, so it wraps. */}
      <span
        className={cn("min-w-0 flex-1 px-1", wrap === false ? "overflow-hidden text-ellipsis whitespace-pre" : WRAPS)}
      >
        {side ? <LineText text={side.text} tokens={tokens} /> : null}
      </span>
    </div>
  );
}

const SplitLine = memo(function SplitLine({
  left,
  right,
  leftTokens,
  rightTokens,
  ...style
}: RowStyle & {
  readonly left: SplitSide | undefined;
  readonly right: SplitSide | undefined;
  readonly leftTokens: ThemedToken[] | undefined;
  readonly rightTokens: ThemedToken[] | undefined;
}) {
  return (
    <div data-slot="diff-viewer-line" className="flex">
      <SideCell side={left} tokens={leftTokens} {...style} />
      <div aria-hidden className="w-px shrink-0 bg-line" />
      <SideCell side={right} tokens={rightTokens} {...style} />
    </div>
  );
});

type Row = UnifiedRow | SplitRow;

/** The same line keeps its key when a fold opens above it. */
const rowKey = (row: Row, index: number): string => {
  if (row.kind === "fold") return row.id;
  if ("line" in row && row.line.kind !== "meta")
    return `${row.line.oldNo ?? "+"}:${row.line.newNo ?? "-"}:${row.line.kind}`;
  if ("left" in row) return `${row.left?.no ?? "+"}|${row.right?.no ?? "-"}`;
  return `${row.kind}${index}`;
};

/** Lines per block: past two of them, a block away from the view is not laid out. */
const BLOCK = 60;
const LINE_PX = 20;

/** The lines. Long ones wrap or scroll sideways (`wrap`); a fold row opens its unchanged lines. */
function DiffViewerBody({ className, ...props }: React.ComponentProps<"div">) {
  const { file, mode, context, wrap, lineNumbers, language, labels } = useDiffViewer();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [scroller, scrolls] = useOverflow<HTMLDivElement>();
  const old = useSideTokens(file.hunks, "old", language);
  const next = useSideTokens(file.hunks, "new", language);
  const rows = useMemo<Row[]>(
    () => (mode === "split" ? splitRows(file.hunks, context, expanded) : unifiedRows(file.hunks, context, expanded)),
    [file.hunks, mode, context, expanded],
  );
  const open = useCallback((id: string) => setExpanded((set) => new Set(set).add(id)), []);
  // The widest line, in characters: the box knows its width even where its lines are not laid out.
  const widest = useMemo(
    () => file.hunks.reduce((max, hunk) => hunk.lines.reduce((m, line) => Math.max(m, line.text.length), max), 0),
    [file.hunks],
  );

  let empty: string | undefined;
  if (file.binary) empty = labels.binary;
  else if (file.hunks.length === 0) empty = labels.noChange;
  if (empty) {
    return (
      <p data-slot="diff-viewer-body" className={cn("m-0 px-4 py-3 text-muted-foreground text-sm", className)}>
        {empty}
      </p>
    );
  }
  const style: RowStyle = { digits: gutterDigits(file.hunks), lineNumbers, wrap };
  const render = (row: Row, index: number) => {
    const key = rowKey(row, index);
    if (row.kind === "fold") return <Fold key={key} row={row} onOpen={open} />;
    if (row.kind === "hunk") return <HunkRow key={key} header={row.header} />;
    if ("line" in row) {
      const { line } = row;
      const tokens = line.kind === "del" ? old.get(line.oldNo ?? 0) : next.get(line.newNo ?? 0);
      return <UnifiedLine key={key} line={line} tokens={tokens} {...style} />;
    }
    if ("left" in row)
      return (
        <SplitLine
          key={key}
          left={row.left}
          right={row.right}
          leftTokens={old.get(row.left?.no ?? 0)}
          rightTokens={next.get(row.right?.no ?? 0)}
          {...style}
        />
      );
    return (
      <div key={key} className="px-3 py-0.5 text-subtle-foreground italic">
        {row.text}
      </div>
    );
  };
  const blocks = rows.length > BLOCK * 2 ? Array.from({ length: Math.ceil(rows.length / BLOCK) }, (_, i) => i) : null;
  return (
    <div
      ref={scroller}
      data-slot="diff-viewer-body"
      {...(scrolls ? { tabIndex: 0, role: "region", "aria-label": file.path } : {})}
      className={cn(
        "overflow-auto overscroll-x-contain font-mono text-xs leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
      {...props}
    >
      <div
        style={{ "--diff-width": `calc(${widest}ch + 9rem)` } as React.CSSProperties}
        className={cn(
          mode === "split"
            ? "min-w-[36rem]"
            : wrap === false
              ? "min-w-(--diff-width)"
              : wrap === undefined && "@xl/diff:min-w-(--diff-width)",
        )}
      >
        {blocks
          ? blocks.map((i) => {
              const block = rows.slice(i * BLOCK, (i + 1) * BLOCK);
              return (
                <div
                  key={i}
                  style={{ contentVisibility: "auto", containIntrinsicHeight: `auto ${block.length * LINE_PX}px` }}
                >
                  {block.map((row, at) => render(row, i * BLOCK + at))}
                </div>
              );
            })
          : rows.map(render)}
      </div>
    </div>
  );
}

export {
  DiffStat,
  DiffStatusBadge,
  DiffViewer,
  DiffViewerActions,
  DiffViewerBody,
  DiffViewerHeader,
  DiffViewerModeToggle,
  DiffViewerTitle,
};
