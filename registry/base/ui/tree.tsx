"use client";

/**
 * Tree — a tree view (files and folders, or any hierarchy) with the WAI-ARIA tree keyboard:
 * arrows, Home/End, `*` (expand siblings), type-ahead, Enter and Space.
 * Two ways to use it:
 *  - data-driven: `<Tree data={nodes} />`, nodes `{ id, label, icon?, children?, hasChildren?, disabled? }`,
 *    with `loadChildren(node)` for lazy branches (`hasChildren: true` and no `children`);
 *  - composed: `<Tree><TreeItem id label icon>…children TreeItem…</TreeItem></Tree>`.
 * Props on Tree: `selectionMode` (none | single | multiple), `selected` / `defaultSelected` /
 * `onSelectedChange`, `expanded` / `defaultExpanded` / `onExpandedChange`, `checkboxes` with
 * `checked` / `defaultChecked` / `onCheckedChange` (ids of checked leaves; a branch shows checked or
 * mixed from them), `onAction` (Enter or double click), `guides` (indentation lines), `defaultIcons`
 * (folder and file icons when a node has none).
 * Parts: Tree, TreeItem (`id`, `label`, `icon`, `hasChildren`, `loading`, `disabled`, `textValue`),
 * and the row's pieces for custom rows: TreeItemRow, TreeItemToggle, TreeItemCheckbox, TreeItemIcon,
 * TreeItemLabel, TreeGroup.
 */
import * as React from "react";

import {
  CheckIcon,
  ChevronRightIcon,
  FileIcon,
  FolderIcon,
  FolderOpenIcon,
  LoaderCircleIcon,
  MinusIcon,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface TreeNode {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  children?: readonly TreeNode[];
  /** A branch whose children are not loaded yet: `loadChildren` fetches them on first expand. */
  hasChildren?: boolean;
  disabled?: boolean;
  /** Text for type-ahead when `label` is not plain text. */
  textValue?: string;
}

type SelectionMode = "none" | "single" | "multiple";
type CheckState = boolean | "indeterminate";

interface TreeContextValue {
  selectionMode: SelectionMode;
  checkboxes: boolean;
  guides: boolean;
  defaultIcons: boolean;
  isExpanded: (id: string) => boolean;
  setExpanded: (id: string, open: boolean) => void;
  isSelected: (id: string) => boolean;
  select: (id: string, how: "replace" | "toggle" | "range" | "add") => void;
  checkState: (id: string) => CheckState;
  toggleChecked: (id: string) => void;
  focusedId: string | null;
  setFocusedId: (id: string) => void;
  register: (id: string, parent: string | null) => () => void;
  action: (id: string) => void;
}

const TreeContext = React.createContext<TreeContextValue | null>(null);

function useTree() {
  const ctx = React.useContext(TreeContext);
  if (!ctx) throw new Error("Tree parts must be used inside <Tree>.");
  return ctx;
}

interface ItemContextValue {
  id: string;
  level: number;
  branch: boolean;
  expanded: boolean;
  loading: boolean;
  disabled: boolean;
}

const ItemContext = React.createContext<ItemContextValue | null>(null);
const LevelContext = React.createContext<{ level: number; parent: string | null }>({ level: 0, parent: null });

function useItem() {
  const ctx = React.useContext(ItemContext);
  if (!ctx) throw new Error("Tree item parts must be used inside <TreeItem>.");
  return ctx;
}

/** A Set kept in state, controlled or not. */
function useIdSet(
  value: readonly string[] | undefined,
  defaultValue: readonly string[] | undefined,
  onChange: ((ids: string[]) => void) | undefined,
) {
  const [inner, setInner] = React.useState<readonly string[]>(defaultValue ?? []);
  const current = value ?? inner;
  const set = React.useMemo(() => new Set(current), [current]);
  const latest = React.useRef(set);
  latest.current = set;
  const update = React.useCallback(
    (next: Set<string>) => {
      const ids = [...next];
      if (value === undefined) setInner(ids);
      onChange?.(ids);
    },
    [value, onChange],
  );
  return [set, update, latest] as const;
}

const ITEM = '[role="treeitem"]';

/** The items a user can reach: not inside a collapsed group. */
function visibleItems(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>(ITEM)).filter(
    (el) => !el.closest('[data-slot="tree-group"][data-state="closed"]'),
  );
}

const textOf = (el: HTMLElement) =>
  (el.dataset.textValue ?? el.querySelector('[data-slot="tree-item-label"]')?.textContent ?? "").trim().toLowerCase();

export interface TreeProps extends Omit<React.ComponentProps<"div">, "onSelect" | "defaultChecked"> {
  /** Data-driven content; omit it and pass TreeItem children instead. */
  data?: readonly TreeNode[];
  /** Fetches a lazy branch's children (data-driven). */
  loadChildren?: (node: TreeNode) => Promise<readonly TreeNode[]>;
  /** Custom label for a data node. */
  renderLabel?: (node: TreeNode) => React.ReactNode;
  selectionMode?: SelectionMode;
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (ids: string[]) => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  checkboxes?: boolean;
  checked?: readonly string[];
  defaultChecked?: readonly string[];
  onCheckedChange?: (ids: string[]) => void;
  /** Enter, or a double click, on an item. */
  onAction?: (id: string) => void;
  /** Vertical lines under each open branch. */
  guides?: boolean;
  /** Folder and file icons for nodes without an icon. */
  defaultIcons?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Tree({
  data,
  loadChildren,
  renderLabel,
  selectionMode = "single",
  selected,
  defaultSelected,
  onSelectedChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  checkboxes = false,
  checked,
  defaultChecked,
  onCheckedChange,
  onAction,
  guides = true,
  defaultIcons = false,
  effect,
  className,
  children,
  onKeyDown,
  ...props
}: TreeProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [expandedSet, setExpandedSet, expandedRef] = useIdSet(expanded, defaultExpanded, onExpandedChange);
  const [selectedSet, setSelectedSet, selectedRef] = useIdSet(selected, defaultSelected, onSelectedChange);
  const [checkedSet, setCheckedSet, checkedRef] = useIdSet(checked, defaultChecked, onCheckedChange);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const anchor = React.useRef<string | null>(null);

  // Parent → children, as the items mount: enough to derive a branch's check state.
  const [structure, setStructure] = React.useState(0);
  const parents = React.useRef(new Map<string, string | null>());
  const register = React.useCallback((id: string, parent: string | null) => {
    parents.current.set(id, parent);
    setStructure((n) => n + 1);
    return () => {
      parents.current.delete(id);
      setStructure((n) => n + 1);
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `structure` changes when items mount or unmount.
  const childrenOf = React.useMemo(() => {
    const map = new Map<string, string[]>();
    for (const [id, parent] of parents.current) {
      if (parent === null) continue;
      const list = map.get(parent);
      if (list) list.push(id);
      else map.set(parent, [id]);
    }
    return map;
  }, [structure]);
  const leavesOf = React.useCallback(
    (id: string): string[] => {
      const kids = childrenOf.get(id);
      return kids ? kids.flatMap(leavesOf) : [id];
    },
    [childrenOf],
  );

  const setExpanded = React.useCallback(
    (id: string, open: boolean) => {
      const next = new Set(expandedRef.current);
      if (open) next.add(id);
      else next.delete(id);
      setExpandedSet(next);
    },
    [expandedRef, setExpandedSet],
  );

  const select = React.useCallback(
    (id: string, how: "replace" | "toggle" | "range" | "add") => {
      if (selectionMode === "none") return;
      const current = selectedRef.current;
      if (selectionMode === "single" || how === "replace") {
        if (selectionMode === "single" && current.has(id) && current.size === 1) return;
        anchor.current = id;
        setSelectedSet(new Set([id]));
        return;
      }
      const next = new Set(current);
      if (how === "toggle") {
        if (next.has(id)) next.delete(id);
        else next.add(id);
        anchor.current = id;
      } else if (how === "add") {
        next.add(id);
      } else {
        const ids = visibleItems(rootRef.current).map((el) => el.dataset.id ?? "");
        const from = ids.indexOf(anchor.current ?? id);
        const to = ids.indexOf(id);
        for (const rangeId of ids.slice(Math.min(from, to), Math.max(from, to) + 1)) next.add(rangeId);
      }
      setSelectedSet(next);
    },
    [selectionMode, selectedRef, setSelectedSet],
  );

  const checkState = React.useCallback(
    (id: string): CheckState => {
      const leaves = leavesOf(id);
      const on = leaves.filter((leaf) => checkedSet.has(leaf)).length;
      return on === 0 ? false : on === leaves.length ? true : "indeterminate";
    },
    [leavesOf, checkedSet],
  );

  const toggleChecked = React.useCallback(
    (id: string) => {
      const leaves = leavesOf(id);
      const next = new Set(checkedRef.current);
      const all = leaves.every((leaf) => next.has(leaf));
      for (const leaf of leaves) {
        if (all) next.delete(leaf);
        else next.add(leaf);
      }
      setCheckedSet(next);
    },
    [leavesOf, checkedRef, setCheckedSet],
  );

  // Roving tab stop: keep it on an item that exists and is visible.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-checked whenever the tree's shape changes.
  React.useLayoutEffect(() => {
    const items = visibleItems(rootRef.current);
    if (focusedId && items.some((el) => el.dataset.id === focusedId)) return;
    const target = items.find((el) => selectedRef.current.has(el.dataset.id ?? "")) ?? items[0];
    setFocusedId(target?.dataset.id ?? null);
  }, [focusedId, structure, expandedSet, selectedRef]);

  const ctx = React.useMemo<TreeContextValue>(
    () => ({
      selectionMode,
      checkboxes,
      guides,
      defaultIcons,
      isExpanded: (id) => expandedSet.has(id),
      setExpanded,
      isSelected: (id) => selectedSet.has(id),
      select,
      checkState,
      toggleChecked,
      focusedId,
      setFocusedId,
      register,
      action: (id) => onAction?.(id),
    }),
    [
      selectionMode,
      checkboxes,
      guides,
      defaultIcons,
      expandedSet,
      setExpanded,
      selectedSet,
      select,
      checkState,
      toggleChecked,
      focusedId,
      register,
      onAction,
    ],
  );

  const typeahead = React.useRef({ text: "", timer: 0 });

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const items = visibleItems(rootRef.current);
    const current = (event.target as HTMLElement).closest<HTMLElement>(ITEM);
    if (!current) return;
    const index = items.indexOf(current);
    const id = current.dataset.id ?? "";
    const isBranch = current.hasAttribute("aria-expanded");
    const isOpen = current.getAttribute("aria-expanded") === "true";
    const disabled = current.getAttribute("aria-disabled") === "true";
    const moveTo = (el: HTMLElement | undefined) => {
      if (!el) return;
      event.preventDefault();
      el.focus();
      setFocusedId(el.dataset.id ?? "");
      if (event.shiftKey && selectionMode === "multiple" && el.getAttribute("aria-disabled") !== "true") {
        select(el.dataset.id ?? "", "add");
      }
    };

    switch (event.key) {
      case "ArrowDown":
        return moveTo(items[index + 1]);
      case "ArrowUp":
        return moveTo(items[index - 1]);
      case "Home":
        return moveTo(items[0]);
      case "End":
        return moveTo(items.at(-1));
      case "ArrowRight":
        event.preventDefault();
        if (isBranch && !isOpen) setExpanded(id, true);
        else if (isOpen) moveTo(items[index + 1]);
        return;
      case "ArrowLeft": {
        event.preventDefault();
        if (isOpen) setExpanded(id, false);
        else moveTo(current.parentElement?.closest<HTMLElement>(ITEM) ?? undefined);
        return;
      }
      case "Enter":
        event.preventDefault();
        if (!disabled) {
          select(id, selectionMode === "multiple" ? "toggle" : "replace");
          onAction?.(id);
        }
        if (isBranch) setExpanded(id, !isOpen);
        return;
      case " ":
        event.preventDefault();
        if (disabled) return;
        if (checkboxes) toggleChecked(id);
        else select(id, selectionMode === "multiple" ? "toggle" : "replace");
        return;
      case "*": {
        event.preventDefault();
        const siblings = Array.from(current.parentElement?.children ?? []).filter(
          (el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("aria-expanded"),
        );
        const next = new Set(expandedRef.current);
        for (const el of siblings) next.add(el.dataset.id ?? "");
        setExpandedSet(next);
        return;
      }
      default:
        break;
    }

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a" && selectionMode === "multiple") {
      event.preventDefault();
      setSelectedSet(
        new Set(items.filter((el) => el.getAttribute("aria-disabled") !== "true").map((el) => el.dataset.id ?? "")),
      );
      return;
    }

    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const t = typeahead.current;
      window.clearTimeout(t.timer);
      t.text += event.key.toLowerCase();
      t.timer = window.setTimeout(() => {
        t.text = "";
      }, 500);
      // A repeated single letter cycles through the items that start with it.
      const repeat = t.text.length > 1 && [...t.text].every((c) => c === t.text[0]);
      const search = repeat ? (t.text[0] ?? "") : t.text;
      const start = repeat || t.text.length === 1 ? index + 1 : index;
      const ordered = [...items.slice(start), ...items.slice(0, start)];
      moveTo(ordered.find((el) => textOf(el).startsWith(search)));
    }
  }

  return (
    <TreeContext.Provider value={ctx}>
      <div
        ref={rootRef}
        role="tree"
        data-slot="tree"
        aria-multiselectable={selectionMode === "multiple" || undefined}
        {...effectProps(effect)}
        className={cn(
          // `isolate`: the guides sit behind the rows, so a hovered or selected row is never crossed by one.
          "isolate flex flex-col text-sm outline-none [--tree-indent:1.25rem]",
          effectClass(effect),
          className,
        )}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {data ? <TreeNodes nodes={data} loadChildren={loadChildren} renderLabel={renderLabel} /> : children}
      </div>
    </TreeContext.Provider>
  );
}

/** Renders data nodes as TreeItems, loading lazy branches on first expand. */
function TreeNodes({
  nodes,
  loadChildren,
  renderLabel,
}: {
  nodes: readonly TreeNode[];
  loadChildren?: TreeProps["loadChildren"];
  renderLabel?: TreeProps["renderLabel"];
}) {
  return nodes.map((node) => (
    <DataItem key={node.id} node={node} loadChildren={loadChildren} renderLabel={renderLabel} />
  ));
}

function DataItem({
  node,
  loadChildren,
  renderLabel,
}: {
  node: TreeNode;
  loadChildren?: TreeProps["loadChildren"];
  renderLabel?: TreeProps["renderLabel"];
}) {
  const tree = useTree();
  const open = tree.isExpanded(node.id);
  const [loaded, setLoaded] = React.useState<readonly TreeNode[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const kids = node.children ?? loaded;
  const lazy = !node.children && node.hasChildren === true;

  React.useEffect(() => {
    if (!open || !lazy || loaded || !loadChildren) return;
    let live = true;
    setLoading(true);
    loadChildren(node).then(
      (result) => {
        if (!live) return;
        setLoaded(result);
        setLoading(false);
      },
      () => {
        if (live) setLoading(false);
      },
    );
    return () => {
      live = false;
    };
  }, [open, lazy, loaded, loadChildren, node]);

  return (
    <TreeItem
      id={node.id}
      label={renderLabel ? renderLabel(node) : node.label}
      icon={node.icon}
      disabled={node.disabled}
      textValue={node.textValue}
      hasChildren={lazy || (kids?.length ?? 0) > 0}
      loading={loading}
    >
      {kids && kids.length > 0 ? (
        <TreeNodes nodes={kids} loadChildren={loadChildren} renderLabel={renderLabel} />
      ) : null}
    </TreeItem>
  );
}

export interface TreeItemProps extends Omit<React.ComponentProps<"div">, "id"> {
  id: string;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  /** A branch even before its children are there (lazy). */
  hasChildren?: boolean;
  /** Children are being fetched: a spinner replaces the chevron. */
  loading?: boolean;
  disabled?: boolean;
  textValue?: string;
  /** Replace the default row (TreeItemRow with toggle, checkbox, icon and label). */
  row?: React.ReactNode;
}

function TreeItem({
  id,
  label,
  icon,
  hasChildren,
  loading = false,
  disabled = false,
  textValue,
  row,
  className,
  children,
  onFocus,
  ...props
}: TreeItemProps) {
  const tree = useTree();
  const { level: parentLevel, parent } = React.useContext(LevelContext);
  const level = parentLevel + 1;
  const branch = hasChildren ?? React.Children.toArray(children).length > 0;
  const expanded = branch && tree.isExpanded(id);
  const selected = tree.isSelected(id);
  const { register } = tree;

  React.useLayoutEffect(() => register(id, parent), [register, id, parent]);

  const item = React.useMemo(
    () => ({ id, level, branch, expanded, loading, disabled }),
    [id, level, branch, expanded, loading, disabled],
  );
  const levelValue = React.useMemo(() => ({ level, parent: id }), [level, id]);

  const checkState = tree.checkState(id);
  return (
    <ItemContext.Provider value={item}>
      <div
        role="treeitem"
        data-slot="tree-item"
        data-id={id}
        data-text-value={textValue}
        aria-level={level}
        aria-expanded={branch ? expanded : undefined}
        aria-selected={tree.selectionMode === "none" ? undefined : selected}
        aria-checked={tree.checkboxes ? (checkState === "indeterminate" ? "mixed" : checkState) : undefined}
        aria-disabled={disabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={tree.focusedId === id ? 0 : -1}
        className={cn(
          "outline-none [&:focus-visible>[data-slot=tree-item-row]]:ring-[3px] [&:focus-visible>[data-slot=tree-item-row]]:ring-ring/50",
          className,
        )}
        onFocus={(event) => {
          onFocus?.(event);
          if (event.target === event.currentTarget) tree.setFocusedId(id);
        }}
        {...props}
      >
        {row ?? (
          <TreeItemRow>
            <TreeItemToggle />
            {tree.checkboxes ? <TreeItemCheckbox /> : null}
            {icon !== undefined || tree.defaultIcons ? <TreeItemIcon>{icon}</TreeItemIcon> : null}
            <TreeItemLabel>{label}</TreeItemLabel>
          </TreeItemRow>
        )}
        {branch ? (
          <LevelContext.Provider value={levelValue}>
            <TreeGroup>{children}</TreeGroup>
          </LevelContext.Provider>
        ) : null}
      </div>
    </ItemContext.Provider>
  );
}

/** The visible line of an item: indented, selectable, clickable. */
function TreeItemRow({ className, style, onClick, onDoubleClick, ...props }: React.ComponentProps<"div">) {
  const tree = useTree();
  const item = useItem();
  const selected = tree.isSelected(item.id);
  return (
    <div
      data-slot="tree-item-row"
      data-selected={selected || undefined}
      data-disabled={item.disabled || undefined}
      className={cn(
        "mt-px flex h-8 cursor-default items-center gap-1.5 rounded-(--nav-radius) pr-2 select-none transition-colors duration-fast",
        "hover:bg-accent hover:text-accent-foreground data-selected:bg-selected data-selected:text-selected-foreground",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      style={{ paddingLeft: `calc(var(--tree-indent) * ${item.level - 1} + 0.25rem)`, ...style }}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || item.disabled) return;
        const li = event.currentTarget.closest<HTMLElement>(ITEM);
        li?.focus();
        tree.setFocusedId(item.id);
        const how = event.shiftKey ? "range" : event.metaKey || event.ctrlKey ? "toggle" : "replace";
        tree.select(item.id, how);
        if (item.branch && how === "replace") tree.setExpanded(item.id, !item.expanded);
      }}
      onDoubleClick={(event) => {
        onDoubleClick?.(event);
        if (!event.defaultPrevented && !item.disabled) tree.action(item.id);
      }}
      {...props}
    />
  );
}

/** The chevron of a branch (a spinner while loading); an empty slot on a leaf keeps labels aligned. */
function TreeItemToggle({ className, onClick, ...props }: React.ComponentProps<"span">) {
  const tree = useTree();
  const item = useItem();
  return (
    <span
      data-slot="tree-item-toggle"
      aria-hidden
      className={cn(
        "flex size-4 shrink-0 items-center justify-center text-muted-foreground in-data-selected:text-selected-foreground [&_svg]:size-4",
        item.branch && "cursor-pointer",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || !item.branch) return;
        event.stopPropagation();
        event.currentTarget.closest<HTMLElement>(ITEM)?.focus();
        tree.setFocusedId(item.id);
        tree.setExpanded(item.id, !item.expanded);
      }}
      {...props}
    >
      {item.loading ? (
        <LoaderCircleIcon className="animate-spin motion-reduced:animate-none" />
      ) : item.branch ? (
        <ChevronRightIcon
          className={cn(
            "transition-[rotate] duration-(--nerve-release) ease-(--nerve-ease-release) motion-reduced:transition-none",
            item.expanded && "rotate-90",
          )}
        />
      ) : null}
    </span>
  );
}

/** A tick box drawn in place: the item itself carries `aria-checked`, so it is not a second control. */
function TreeItemCheckbox({ className, onClick, ...props }: React.ComponentProps<"span">) {
  const tree = useTree();
  const item = useItem();
  const state = tree.checkState(item.id);
  return (
    <span
      data-slot="tree-item-checkbox"
      data-state={state === "indeterminate" ? "indeterminate" : state ? "checked" : "unchecked"}
      aria-hidden
      className={cn(
        "flex size-(--check-size) shrink-0 cursor-pointer items-center justify-center rounded-(--check-radius) border-(length:--check-line-width) border-(--check-line) bg-(--check-fill) text-primary-foreground shadow-(--check-shadow) transition-colors duration-fast [&_svg]:size-[calc(var(--check-size)*0.8)] [&_svg]:[stroke-width:var(--check-stroke)] [&_svg]:transition-[scale] [&_svg]:duration-(--nerve-release) [&_svg]:ease-(--nerve-ease-release) starting:[&_svg]:scale-50 motion-reduced:[&_svg]:transition-none",
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || item.disabled) return;
        event.stopPropagation();
        tree.toggleChecked(item.id);
      }}
      {...props}
    >
      {state === "indeterminate" ? <MinusIcon /> : state ? <CheckIcon /> : null}
    </span>
  );
}

/** The node's icon; with `defaultIcons`, a folder (open or closed) or a file when none is given. */
function TreeItemIcon({ className, children, ...props }: React.ComponentProps<"span">) {
  const item = useItem();
  const fallback = item.branch ? item.expanded ? <FolderOpenIcon /> : <FolderIcon /> : <FileIcon />;
  return (
    <span
      data-slot="tree-item-icon"
      aria-hidden
      className={cn(
        "flex shrink-0 items-center text-muted-foreground in-data-selected:text-selected-foreground [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children ?? fallback}
    </span>
  );
}

function TreeItemLabel({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="tree-item-label" className={cn("min-w-0 flex-1 truncate", className)} {...props} />;
}

/** The children of a branch: opens and closes by animating its height, with a guide line. */
function TreeGroup({ className, children, ...props }: React.ComponentProps<"div">) {
  const tree = useTree();
  const item = useItem();
  return (
    <div
      data-slot="tree-group"
      data-state={item.expanded ? "open" : "closed"}
      inert={!item.expanded}
      className="grid transition-[grid-template-rows] duration-base ease-standard motion-reduced:transition-none data-[state=closed]:grid-rows-[0fr] data-[state=open]:grid-rows-[1fr]"
    >
      <div
        role="group"
        className={cn(
          "relative min-h-0 overflow-hidden",
          tree.guides &&
            "before:absolute before:inset-y-0.5 before:-z-1 before:left-(--tree-guide) before:w-px before:bg-line before:content-['']",
          className,
        )}
        style={
          { "--tree-guide": `calc(var(--tree-indent) * ${item.level - 1} + 0.75rem - 0.5px)` } as React.CSSProperties
        }
        {...props}
      >
        {children}
      </div>
    </div>
  );
}

export { Tree, TreeGroup, TreeItem, TreeItemCheckbox, TreeItemIcon, TreeItemLabel, TreeItemRow, TreeItemToggle };
