"use client";
/**
 * JsonInspector — interactive collapsible tree viewer for webhook payloads,
 * API responses, and configs. Includes type-coded theme token values, live key
 * and value search with match counter, JSONPath & value copy buttons, expand /
 * collapse all, and optional `compareWith` structural diff highlighting.
 *
 *   <JsonInspector data={payload} defaultExpandDepth={2} />
 *   <JsonInspector data={nextPayload} compareWith={prevPayload} />
 */

import * as React from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  GitCompare,
  Search,
  X,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type JsonDiffKind = "unchanged" | "added" | "removed" | "changed";

export interface JsonInspectorProps extends Omit<React.ComponentProps<"div">, "children" | "onCopy"> {
  /** Primary JSON-compatible value to inspect. */
  data: unknown;
  /** Optional baseline value to diff against (`data` is treated as the current/new snapshot). */
  compareWith?: unknown;
  /** Number of nesting levels expanded initially. Default 2. */
  defaultExpandDepth?: number;
  /** Show live key/value search input in the toolbar. Default true. */
  searchable?: boolean;
  /** Show the top toolbar (search, diff summary, expand/collapse controls). Default true. */
  showToolbar?: boolean;
  /** Root label used in JSONPath expressions. Default `"$"`. */
  rootName?: string;
  /** Optional max height for the scrollable tree body. */
  maxHeight?: number | string;
  /** Tighter vertical rhythm for dense inspection panels. Default `false`. */
  compact?: boolean;
  /** Container framing variant. Default `"default"`. */
  variant?: "default" | "flat" | "bordered";
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Called whenever a user copies a JSONPath or formatted value. */
  onCopy?: (text: string, kind: "path" | "value") => void;
}

type ValueKind = "object" | "array" | "string" | "number" | "boolean" | "null" | "undefined";

interface TreeNode {
  path: string;
  keyLabel: string | null;
  value: unknown;
  previousValue?: unknown;
  kind: ValueKind;
  diff: JsonDiffKind;
  hasDiffDescendant: boolean;
  children: TreeNode[];
  depth: number;
}

const MISSING = Symbol("json-inspector-missing");

function getKind(value: unknown): ValueKind {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return "array";
  const t = typeof value;
  if (t === "string") return "string";
  if (t === "number") return "number";
  if (t === "boolean") return "boolean";
  if (t === "object") return "object";
  return "string";
}

function isPlainContainer(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function joinPath(parent: string, key: string | number): string {
  if (typeof key === "number") return `${parent}[${key}]`;
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) return `${parent}.${key}`;
  return `${parent}[${JSON.stringify(key)}]`;
}

function formatPrimitive(value: unknown, kind: ValueKind): string {
  if (kind === "string") return JSON.stringify(String(value));
  if (kind === "null") return "null";
  if (kind === "undefined") return "undefined";
  if (kind === "boolean" || kind === "number") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function buildTree(
  curr: unknown,
  prev: unknown,
  path: string,
  keyLabel: string | null,
  depth: number,
  diffMode: boolean,
  seen: WeakSet<object>,
): TreeNode {
  if (diffMode && curr === MISSING) {
    const kind = getKind(prev);
    const children: TreeNode[] = [];
    if ((kind === "object" || kind === "array") && typeof prev === "object" && prev !== null && !seen.has(prev)) {
      seen.add(prev);
      if (Array.isArray(prev)) {
        prev.forEach((item, idx) => {
          children.push(buildTree(MISSING, item, joinPath(path, idx), `[${idx}]`, depth + 1, true, seen));
        });
      } else {
        for (const [k, v] of Object.entries(prev as Record<string, unknown>)) {
          children.push(buildTree(MISSING, v, joinPath(path, k), k, depth + 1, true, seen));
        }
      }
      seen.delete(prev);
    }
    return {
      path,
      keyLabel,
      value: prev,
      previousValue: prev,
      kind,
      diff: "removed",
      hasDiffDescendant: children.length > 0,
      children,
      depth,
    };
  }

  const isAdded = diffMode && prev === MISSING;
  const kind = getKind(curr);
  const children: TreeNode[] = [];

  if (diffMode && !isAdded && isPlainContainer(curr) && isPlainContainer(prev)) {
    if (!seen.has(curr)) {
      seen.add(curr);
      const keys = [...Object.keys(curr)];
      for (const k of Object.keys(prev)) {
        if (!(k in curr)) keys.push(k);
      }
      for (const k of keys) {
        const nextCurr = k in curr ? curr[k] : MISSING;
        const nextPrev = k in prev ? prev[k] : MISSING;
        children.push(buildTree(nextCurr, nextPrev, joinPath(path, k), k, depth + 1, true, seen));
      }
      seen.delete(curr);
    }
    const hasDiffDescendant = children.some((c) => c.diff !== "unchanged" || c.hasDiffDescendant);
    return { path, keyLabel, value: curr, kind, diff: "unchanged", hasDiffDescendant, children, depth };
  }

  if (diffMode && !isAdded && Array.isArray(curr) && Array.isArray(prev)) {
    if (!seen.has(curr)) {
      seen.add(curr);
      const maxLen = Math.max(curr.length, prev.length);
      for (let i = 0; i < maxLen; i++) {
        const nextCurr = i < curr.length ? curr[i] : MISSING;
        const nextPrev = i < prev.length ? prev[i] : MISSING;
        children.push(buildTree(nextCurr, nextPrev, joinPath(path, i), `[${i}]`, depth + 1, true, seen));
      }
      seen.delete(curr);
    }
    const hasDiffDescendant = children.some((c) => c.diff !== "unchanged" || c.hasDiffDescendant);
    return { path, keyLabel, value: curr, kind, diff: "unchanged", hasDiffDescendant, children, depth };
  }

  if ((kind === "object" || kind === "array") && typeof curr === "object" && curr !== null && !seen.has(curr)) {
    seen.add(curr);
    if (Array.isArray(curr)) {
      curr.forEach((item, idx) => {
        children.push(
          buildTree(item, isAdded ? MISSING : item, joinPath(path, idx), `[${idx}]`, depth + 1, diffMode, seen),
        );
      });
    } else {
      for (const [k, v] of Object.entries(curr as Record<string, unknown>)) {
        children.push(buildTree(v, isAdded ? MISSING : v, joinPath(path, k), k, depth + 1, diffMode, seen));
      }
    }
    seen.delete(curr);
  }

  let diff: JsonDiffKind = "unchanged";
  let previousValue: unknown;
  if (isAdded) {
    diff = "added";
  } else if (diffMode && !Object.is(curr, prev)) {
    diff = "changed";
    previousValue = prev;
  }

  return {
    path,
    keyLabel,
    value: curr,
    previousValue,
    kind,
    diff,
    hasDiffDescendant: children.some((c) => c.diff !== "unchanged" || c.hasDiffDescendant),
    children,
    depth,
  };
}

function collectContainerPaths(node: TreeNode, maxDepth: number, out: Set<string>) {
  if (node.children.length > 0 && node.depth < maxDepth) {
    out.add(node.path);
  }
  for (const child of node.children) {
    collectContainerPaths(child, maxDepth, out);
  }
}

function collectDiffStats(node: TreeNode): { added: number; removed: number; changed: number } {
  const counts = { added: 0, removed: 0, changed: 0 };
  const walk = (n: TreeNode) => {
    if (n.diff === "added") {
      counts.added += 1;
      return;
    }
    if (n.diff === "removed") {
      counts.removed += 1;
      return;
    }
    if (n.diff === "changed") {
      counts.changed += 1;
      return;
    }
    for (const child of n.children) walk(child);
  };
  walk(node);
  return counts;
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  if (!query) return text;
  const lower = text.toLowerCase();
  const qLower = query.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return text;
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let pos = idx;
  let k = 0;
  while (pos !== -1) {
    if (pos > cursor) parts.push(text.slice(cursor, pos));
    parts.push(
      <mark key={k++} className="rounded-xs bg-primary/20 px-0.5 text-foreground">
        {text.slice(pos, pos + query.length)}
      </mark>,
    );
    cursor = pos + query.length;
    pos = lower.indexOf(qLower, cursor);
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

function valueTokenClass(kind: ValueKind): string {
  if (kind === "string") return "text-success";
  if (kind === "number") return "text-info";
  if (kind === "boolean") return "text-warning";
  return "text-muted-foreground";
}

function safeCopy(text: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

function JsonInspector({
  data,
  compareWith,
  defaultExpandDepth = 2,
  searchable = true,
  showToolbar = true,
  rootName = "$",
  maxHeight,
  compact = false,
  variant = "default",
  effect = "inherit",
  onCopy,
  className,
  ...props
}: JsonInspectorProps) {
  const diffMode = compareWith !== undefined;

  const root = React.useMemo(
    () => buildTree(data, diffMode ? compareWith : data, rootName, null, 0, diffMode, new WeakSet()),
    [data, compareWith, diffMode, rootName],
  );

  const [expanded, setExpanded] = React.useState<Set<string>>(() => {
    const initial = new Set<string>();
    collectContainerPaths(root, defaultExpandDepth, initial);
    return initial;
  });
  const [query, setQuery] = React.useState("");
  const [changesOnly, setChangesOnly] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const trimmedQuery = query.trim();

  // Compute search match set and ancestor visibility set.
  const searchState = React.useMemo(() => {
    if (!trimmedQuery) {
      return { matchCount: 0, visiblePaths: null as Set<string> | null, forceExpand: new Set<string>() };
    }
    const q = trimmedQuery.toLowerCase();
    const visiblePaths = new Set<string>();
    const forceExpand = new Set<string>();
    let matchCount = 0;

    const visit = (node: TreeNode): boolean => {
      const keyHit = node.keyLabel?.toLowerCase().includes(q) ?? false;
      const isLeaf = node.children.length === 0;
      const valText = isLeaf ? formatPrimitive(node.value, node.kind).toLowerCase() : "";
      const prevText =
        node.diff === "changed" && node.previousValue !== undefined
          ? formatPrimitive(node.previousValue, getKind(node.previousValue)).toLowerCase()
          : "";
      const valueHit = isLeaf && (valText.includes(q) || prevText.includes(q));
      const selfHit = keyHit || valueHit;
      if (selfHit) matchCount += 1;

      let childHit = false;
      for (const child of node.children) {
        if (visit(child)) childHit = true;
      }

      if (selfHit || childHit) {
        visiblePaths.add(node.path);
        if (childHit) forceExpand.add(node.path);
        return true;
      }
      return false;
    };

    visit(root);
    return { matchCount, visiblePaths, forceExpand };
  }, [root, trimmedQuery]);

  const diffStats = React.useMemo(() => (diffMode ? collectDiffStats(root) : null), [diffMode, root]);

  const toggleNode = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const expandAll = () => {
    const all = new Set<string>();
    collectContainerPaths(root, Number.POSITIVE_INFINITY, all);
    setExpanded(all);
  };

  const collapseAll = () => {
    setExpanded(new Set([root.path]));
  };

  const triggerCopy = (id: string, text: string, kind: "path" | "value") => {
    safeCopy(text);
    onCopy?.(text, kind);
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 1500);
  };

  const renderNode = (node: TreeNode): React.ReactNode => {
    if (searchState.visiblePaths && !searchState.visiblePaths.has(node.path)) {
      return null;
    }
    if (diffMode && changesOnly && node.diff === "unchanged" && !node.hasDiffDescendant) {
      return null;
    }

    const isContainer = node.kind === "object" || node.kind === "array";
    const hasChildren = node.children.length > 0;
    const isOpen = hasChildren && (expanded.has(node.path) || searchState.forceExpand.has(node.path));

    const openBrace = node.kind === "array" ? "[" : "{";
    const closeBrace = node.kind === "array" ? "]" : "}";
    const countLabel =
      node.kind === "array"
        ? `${node.children.length} ${node.children.length === 1 ? "item" : "items"}`
        : `${node.children.length} ${node.children.length === 1 ? "key" : "keys"}`;

    const diffRowClass =
      node.diff === "added"
        ? "bg-success/10"
        : node.diff === "removed"
          ? "bg-destructive/10"
          : node.diff === "changed"
            ? "bg-warning/15"
            : undefined;

    const diffMarker =
      node.diff === "added" ? "+" : node.diff === "removed" ? "−" : node.diff === "changed" ? "~" : null;
    const diffMarkerClass =
      node.diff === "added"
        ? "text-success"
        : node.diff === "removed"
          ? "text-destructive"
          : node.diff === "changed"
            ? "text-warning"
            : "text-muted-foreground";

    const pathCopyKey = `path:${node.path}`;
    const valueCopyKey = `val:${node.path}`;

    return (
      <div
        key={node.path}
        data-slot="json-inspector-node"
        data-diff={node.diff !== "unchanged" ? node.diff : undefined}
      >
        <div
          className={cn(
            "group flex items-start gap-1 rounded-xs px-1.5 font-mono text-xs transition-colors duration-fast ease-standard hover:bg-muted/60",
            compact ? "py-0 leading-4" : "py-0.5 leading-5",
            diffRowClass,
          )}
          style={{ paddingLeft: `${node.depth * (compact ? 12 : 16) + 6}px` }}
        >
          {/* Diff marker gutter */}
          {diffMode && (
            <span
              data-slot="json-inspector-diff"
              aria-hidden="true"
              className={cn("inline-block w-3 shrink-0 text-center font-semibold select-none", diffMarkerClass)}
            >
              {diffMarker ?? " "}
            </span>
          )}

          {/* Disclosure button or spacer */}
          {hasChildren ? (
            <button
              type="button"
              aria-expanded={isOpen}
              aria-label={`${isOpen ? "Collapse" : "Expand"} ${node.keyLabel ?? rootName}`}
              onClick={() => toggleNode(node.path)}
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-xs text-muted-foreground outline-none",
                compact ? "size-4" : "-mx-1 -my-0.5 size-6",
                "hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              {isOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
          ) : (
            <span aria-hidden="true" className="inline-block size-4 shrink-0" />
          )}

          {/* Key + value readout */}
          <div className={cn("min-w-0 flex-1 break-all", node.diff === "removed" && "line-through opacity-80")}>
            {node.keyLabel !== null && (
              <>
                <span className="text-primary">{renderHighlightedText(node.keyLabel, trimmedQuery)}</span>
                <span className="text-muted-foreground">: </span>
              </>
            )}

            {isContainer ? (
              hasChildren ? (
                // A second, larger pointer target for the same toggle: the chevron is the keyboard's.
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => toggleNode(node.path)}
                  className="inline-flex min-w-6 items-center gap-1.5 text-left text-muted-foreground outline-none hover:text-foreground focus-visible:underline"
                >
                  <span>{openBrace}</span>
                  {!isOpen && (
                    <>
                      <span className="rounded-xs bg-muted px-1 py-px text-2xs text-muted-foreground tabular-nums">
                        {countLabel}
                      </span>
                      <span>{closeBrace}</span>
                    </>
                  )}
                </button>
              ) : (
                <span className="text-muted-foreground">
                  {openBrace}
                  {closeBrace}
                </span>
              )
            ) : node.diff === "changed" && node.previousValue !== undefined ? (
              <span data-slot="json-inspector-value" className="inline-flex flex-wrap items-baseline gap-1.5">
                <span className="text-muted-foreground line-through">
                  {renderHighlightedText(
                    formatPrimitive(node.previousValue, getKind(node.previousValue)),
                    trimmedQuery,
                  )}
                </span>
                <span className="text-muted-foreground">→</span>
                <span className={valueTokenClass(node.kind)}>
                  {renderHighlightedText(formatPrimitive(node.value, node.kind), trimmedQuery)}
                </span>
              </span>
            ) : (
              <span data-slot="json-inspector-value" className={valueTokenClass(node.kind)}>
                {renderHighlightedText(formatPrimitive(node.value, node.kind), trimmedQuery)}
              </span>
            )}
          </div>

          {/* Row copy actions */}
          <div className="ml-2 flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
            <button
              type="button"
              title={`Copy path (${node.path})`}
              aria-label={`Copy JSONPath ${node.path}`}
              onClick={() => triggerCopy(pathCopyKey, node.path, "path")}
              className="inline-flex h-5 items-center gap-1 rounded-xs border border-line/80 bg-surface-raised surface-raised px-1.5 text-2xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copiedId === pathCopyKey ? <Check className="size-2.5 text-success" /> : <span>path</span>}
            </button>
            <button
              type="button"
              title="Copy formatted JSON value"
              aria-label={`Copy value at ${node.path}`}
              onClick={() => {
                let formatted = "";
                try {
                  formatted = JSON.stringify(node.value, null, 2) ?? String(node.value);
                } catch {
                  formatted = String(node.value);
                }
                triggerCopy(valueCopyKey, formatted, "value");
              }}
              className="inline-flex size-5 items-center justify-center rounded-xs border border-line/80 bg-surface-raised surface-raised text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copiedId === valueCopyKey ? <Check className="size-2.5 text-success" /> : <Copy className="size-2.5" />}
            </button>
          </div>
        </div>

        {hasChildren && isOpen && (
          <div>
            {node.children.map((child) => renderNode(child))}
            <div
              aria-hidden="true"
              className="font-mono text-xs leading-5 text-muted-foreground select-none"
              style={{ paddingLeft: `${node.depth * 16 + (diffMode ? 38 : 26)}px` }}
            >
              {closeBrace}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderedTree = renderNode(root);

  return (
    <div
      data-slot="json-inspector"
      data-diff-mode={diffMode ? "true" : undefined}
      data-variant={variant}
      data-compact={compact || undefined}
      {...effectProps(effect)}
      className={cn(
        "flex w-full flex-col overflow-hidden @container rounded-(--card-radius) text-card-foreground transition-[border-color,box-shadow] duration-base ease-standard",
        variant === "flat"
          ? "surface-sunken bg-surface-sunken/50 shadow-none"
          : variant === "bordered"
            ? "border border-line-strong surface-raised bg-surface-raised shadow-none"
            : "surface-raised bg-surface-raised shadow-[0_0_0_1px_var(--color-line)]",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {showToolbar && (
        <div
          data-slot="json-inspector-toolbar"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-line surface-sunken bg-surface-sunken px-3 py-2"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {searchable && (
              <div className="relative flex max-w-xs flex-1 items-center">
                <Search className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter keys or values..."
                  aria-label="Filter JSON keys and values"
                  className="h-7 w-full rounded-(--field-radius) border border-input bg-field pr-7 pl-7 text-xs text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    className="absolute right-1.5 inline-flex size-4 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            )}

            {trimmedQuery && (
              <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">
                {searchState.matchCount} {searchState.matchCount === 1 ? "match" : "matches"}
              </span>
            )}

            {diffStats && (
              <div className="flex flex-wrap items-center gap-2 font-mono text-2xs tabular-nums">
                <span className="text-success">+{diffStats.added}</span>
                <span className="text-destructive">−{diffStats.removed}</span>
                <span className="text-warning">~{diffStats.changed}</span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {diffMode && (
              <button
                type="button"
                aria-pressed={changesOnly}
                onClick={() => setChangesOnly((v) => !v)}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-(--button-radius) border px-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  changesOnly
                    ? "border-primary/40 bg-primary/10 font-medium text-primary"
                    : "border-line bg-control-outline text-muted-foreground hover:text-foreground",
                )}
              >
                <GitCompare className="size-3" />
                Changes only
              </button>
            )}
            <button
              type="button"
              title="Expand all nodes"
              aria-label="Expand all nodes"
              onClick={expandAll}
              className="inline-flex h-7 items-center gap-1 rounded-(--button-radius) border border-line bg-control-outline px-2 text-xs text-muted-foreground transition-colors hover:bg-control-outline-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronsUpDown className="size-3" />
              Expand
            </button>
            <button
              type="button"
              title="Collapse all nodes"
              aria-label="Collapse all nodes"
              onClick={collapseAll}
              className="inline-flex h-7 items-center gap-1 rounded-(--button-radius) border border-line bg-control-outline px-2 text-xs text-muted-foreground transition-colors hover:bg-control-outline-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronsDownUp className="size-3" />
              Collapse
            </button>
          </div>
        </div>
      )}

      <div data-slot="json-inspector-tree" className="overflow-auto p-2" style={maxHeight ? { maxHeight } : undefined}>
        {renderedTree ?? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            {trimmedQuery ? `No properties matching "${trimmedQuery}".` : "No differences found."}
          </div>
        )}
      </div>
    </div>
  );
}

export { JsonInspector };
