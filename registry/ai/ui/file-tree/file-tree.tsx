"use client";

/**
 * File tree — a file explorer composed from the library's `tree`: an icon per file type, a git
 * status mark per file (folders show a dot when something inside changed), a context menu per row
 * (open, rename, new file, new folder, copy path, delete, plus your own items), inline rename and
 * creation, F2 / Delete keys, and drag a row onto a folder to move it. Copied from Maestro
 * (`apps/web/src/features/files/{lists,file-icons,file-menu}.tsx`, `memory/tree.tsx` for the dots),
 * detached from its RPC, actions store and i18n: every action is a prop.
 *
 *   <FileTree files={buildFileTree(paths)} git={{ "src/app.tsx": "M" }}
 *     onOpen={open} onRename={rename} onDelete={remove} onCreateFile={create} onMove={move} />
 *
 * Props: `files` (FileTreeNode[]: { path, name?, kind?, children? }; `buildFileTree(paths)` makes
 * them from paths), `git` ({ [path]: status }), `onOpen`, `onRename(path, name)`, `onDelete`,
 * `onCreateFile(dir, name)`, `onCreateFolder(dir, name)`, `onMove(path, toDir)`, `onCopyPath`,
 * `menuItems(node)` (extra context-menu items), `selected` / `onSelectedChange`, `expanded` /
 * `defaultExpanded` / `onExpandedChange`, `labels`, `effect` (the material when the tree is drawn as a
 * panel; inherits the global effect). An action left out hides its menu entry. Rows grow to 44px
 * on touch screens.
 * Also exported: `buildFileTree`; in `file-icons.tsx`, `FileTypeIcon`, `GitStatusMark`, `fileLook`.
 */
import type * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type FileKind, FileTypeIcon, type GitStatus, GitStatusMark } from "@/registry/ai/ui/file-tree/file-icons";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/registry/base/ui/context-menu";
import { Tree, TreeItem, TreeItemLabel, TreeItemRow, TreeItemToggle } from "@/registry/base/ui/tree";
import {
  ClipboardCopyIcon,
  CodeIcon,
  FilePlusIcon,
  FolderPlusIcon,
  PencilIcon,
  Trash2Icon,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export interface FileTreeNode {
  /** The full path, also the node's id ("src/app.tsx"). */
  path: string;
  /** Defaults to the last segment of the path. */
  name?: string;
  /** Defaults to "dir" when the node has children. */
  kind?: FileKind;
  children?: FileTreeNode[];
  disabled?: boolean;
}

export interface FileTreeLabels {
  tree: string;
  open: string;
  rename: string;
  newFile: string;
  newFolder: string;
  copyPath: string;
  delete: string;
  nameField: string;
  changedInside: string;
}

const defaultLabels: FileTreeLabels = {
  tree: "Files",
  open: "Open",
  rename: "Rename",
  newFile: "New file",
  newFolder: "New folder",
  copyPath: "Copy path",
  delete: "Delete",
  nameField: "Name",
  changedInside: "Changes inside",
};

const nameOf = (node: FileTreeNode) => node.name ?? node.path.replace(/\/$/, "").split("/").pop() ?? node.path;
const kindOf = (node: FileTreeNode): FileKind => node.kind ?? (node.children ? "dir" : "file");
const parentOf = (path: string) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");

/** Nests flat paths ("src/lib/date.ts") into folders, folders first, then by name. */
export function buildFileTree(paths: readonly string[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  const dirs = new Map<string, FileTreeNode>();
  const childrenOf = (dir: string) => (dir === "" ? root : (dirs.get(dir)?.children ?? root));
  for (const raw of paths) {
    const isDir = raw.endsWith("/");
    const parts = raw.replace(/\/$/, "").split("/");
    for (let i = 1; i < parts.length + (isDir ? 1 : 0); i++) {
      const dir = parts.slice(0, i).join("/");
      if (dirs.has(dir)) continue;
      const node: FileTreeNode = { path: dir, kind: "dir", children: [] };
      dirs.set(dir, node);
      childrenOf(parentOf(dir)).push(node);
    }
    if (!isDir) childrenOf(parentOf(raw)).push({ path: raw, kind: "file" });
  }
  const sort = (nodes: FileTreeNode[]) => {
    nodes.sort((a, b) => {
      const ad = kindOf(a) === "dir" ? 0 : 1;
      const bd = kindOf(b) === "dir" ? 0 : 1;
      return ad - bd || nameOf(a).localeCompare(nameOf(b));
    });
    for (const node of nodes) if (node.children) sort(node.children);
  };
  sort(root);
  return root;
}

type Draft = { kind: "rename"; path: string } | { kind: "create"; dir: string; what: "file" | "dir" };

export interface FileTreeProps
  extends Omit<React.ComponentProps<typeof Tree>, "data" | "children" | "onAction" | "expanded" | "defaultExpanded"> {
  files: readonly FileTreeNode[];
  git?: Readonly<Record<string, GitStatus>>;
  onOpen?: (path: string) => void;
  onRename?: (path: string, name: string) => void;
  onDelete?: (path: string) => void;
  onCreateFile?: (dir: string, name: string) => void;
  onCreateFolder?: (dir: string, name: string) => void;
  /** Dragging a row onto a folder (or the empty space, for the root) moves it there. */
  onMove?: (path: string, toDir: string) => void;
  onCopyPath?: (path: string) => void;
  /** More context-menu items for a row. */
  menuItems?: (node: FileTreeNode) => React.ReactNode;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  labels?: Partial<FileTreeLabels>;
  /** Surface material when the tree is a panel; inherits the global `data-effect` when omitted. */
  effect?: EffectProp;
}

function NameField({
  initial,
  label,
  onCommit,
  onCancel,
}: {
  initial: string;
  label: string;
  onCommit: (name: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const focus = () => {
      const input = ref.current;
      if (!input || document.activeElement === input) return;
      input.focus();
      const dot = initial.lastIndexOf(".");
      input.setSelectionRange(0, dot > 0 ? dot : initial.length);
    };
    focus();
    // Again once a closing menu has settled.
    const timer = window.setTimeout(focus, 0);
    return () => window.clearTimeout(timer);
  }, [initial]);
  const finish = (commit: boolean) => {
    if (done.current) return;
    done.current = true;
    const value = ref.current?.value.trim() ?? "";
    if (commit && value !== "" && value !== initial) onCommit(value);
    else onCancel();
  };
  return (
    <input
      ref={ref}
      data-slot="file-tree-name-field"
      aria-label={label}
      defaultValue={initial}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        // The tree's keys (arrows, type-ahead) stay out of the field.
        event.stopPropagation();
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      }}
      onBlur={() => finish(true)}
      className="h-6 min-w-0 flex-1 rounded-(--field-radius) border border-ring bg-field px-1.5 text-sm outline-none ring-[3px] ring-ring/30"
    />
  );
}

function FileTree({
  files,
  git = {},
  onOpen,
  onRename,
  onDelete,
  onCreateFile,
  onCreateFolder,
  onMove,
  onCopyPath,
  menuItems,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  labels: labelsProp,
  effect,
  className,
  onKeyDown,
  ...props
}: FileTreeProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const fx = useActiveEffect(effect);
  const [innerExpanded, setInnerExpanded] = useState<readonly string[]>(defaultExpanded);
  const expanded = expandedProp ?? innerExpanded;
  const setExpanded = useCallback(
    (ids: string[]) => {
      if (expandedProp === undefined) setInnerExpanded(ids);
      onExpandedChange?.(ids);
    },
    [expandedProp, onExpandedChange],
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const dragged = useRef<string | null>(null);
  // A field opened from the menu keeps the focus the menu would give back to its row.
  const keepFocus = useRef(false);
  const openDraft = (next: Draft) => {
    keepFocus.current = true;
    setDraft(next);
  };

  const byPath = useMemo(() => {
    const map = new Map<string, FileTreeNode>();
    const walk = (nodes: readonly FileTreeNode[]) => {
      for (const node of nodes) {
        map.set(node.path, node);
        if (node.children) walk(node.children);
      }
    };
    walk(files);
    return map;
  }, [files]);

  // Folders holding a change.
  const changedDirs = useMemo(() => {
    const set = new Set<string>();
    for (const path of Object.keys(git)) {
      for (let dir = parentOf(path); dir !== ""; dir = parentOf(dir)) set.add(dir);
    }
    return set;
  }, [git]);

  const startCreate = (node: FileTreeNode, what: "file" | "dir") => {
    const dir = kindOf(node) === "dir" ? node.path : parentOf(node.path);
    if (dir !== "" && !expanded.includes(dir)) setExpanded([...expanded, dir]);
    openDraft({ kind: "create", dir, what });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const id = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')?.dataset.id;
    if (!id) return;
    if (event.key === "F2" && onRename) {
      event.preventDefault();
      setDraft({ kind: "rename", path: id });
    } else if ((event.key === "Delete" || (event.key === "Backspace" && event.metaKey)) && onDelete) {
      event.preventDefault();
      onDelete(id);
    }
  };

  const dragProps = (node: FileTreeNode) => {
    if (!onMove) return {};
    const isDir = kindOf(node) === "dir";
    return {
      draggable: !node.disabled && draft === null,
      onDragStart: (event: React.DragEvent) => {
        dragged.current = node.path;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", node.path);
      },
      onDragEnd: () => {
        dragged.current = null;
        setDropTarget(null);
      },
      onDragOver: (event: React.DragEvent) => {
        const from = dragged.current;
        const toDir = isDir ? node.path : parentOf(node.path);
        if (!from || from === toDir || toDir === parentOf(from) || `${toDir}/`.startsWith(`${from}/`)) return;
        event.preventDefault();
        event.stopPropagation();
        setDropTarget(toDir);
      },
      onDrop: (event: React.DragEvent) => {
        const from = dragged.current;
        const toDir = isDir ? node.path : parentOf(node.path);
        event.preventDefault();
        event.stopPropagation();
        setDropTarget(null);
        if (from && from !== toDir) onMove(from, toDir);
      },
    };
  };

  const createRow = (dir: string) =>
    draft?.kind === "create" && draft.dir === dir ? (
      <TreeItem
        key="__new__"
        id={`${dir}/__new__`}
        row={
          <TreeItemRow>
            <TreeItemToggle />
            <FileTypeIcon name="" kind={draft.what} />
            <NameField
              initial=""
              label={labels.nameField}
              onCommit={(name) => {
                setDraft(null);
                (draft.what === "dir" ? onCreateFolder : onCreateFile)?.(dir, name);
              }}
              onCancel={() => setDraft(null)}
            />
          </TreeItemRow>
        }
      />
    ) : null;

  const renderNode = (node: FileTreeNode): React.ReactNode => {
    const kind = kindOf(node);
    const name = nameOf(node);
    const status = git[node.path];
    const renaming = draft?.kind === "rename" && draft.path === node.path;
    const isOpen = expanded.includes(node.path);
    const row = (
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <TreeItemRow
            data-path={node.path}
            data-git={status}
            data-drop-target={dropTarget === node.path || undefined}
            className={cn(
              "h-7 text-[0.8125rem] pointer-coarse:h-11 data-drop-target:bg-accent data-drop-target:ring-1 data-drop-target:ring-ring",
              status === "D" && "text-muted-foreground line-through",
            )}
            {...dragProps(node)}
          >
            <TreeItemToggle />
            <FileTypeIcon name={name} kind={kind} open={isOpen} />
            {renaming ? (
              <NameField
                initial={name}
                label={labels.nameField}
                onCommit={(next) => {
                  setDraft(null);
                  onRename?.(node.path, next);
                }}
                onCancel={() => setDraft(null)}
              />
            ) : (
              <TreeItemLabel>{name}</TreeItemLabel>
            )}
            {status ? (
              <GitStatusMark status={status} />
            ) : kind === "dir" && changedDirs.has(node.path) ? (
              <span
                role="img"
                aria-label={labels.changedInside}
                title={labels.changedInside}
                data-slot="file-tree-change-dot"
                className="mr-1 size-1.5 shrink-0 rounded-full bg-warning"
              />
            ) : null}
          </TreeItemRow>
        </ContextMenuTrigger>
        <ContextMenuContent
          className="min-w-48"
          onCloseAutoFocus={(event) => {
            if (!keepFocus.current) return;
            keepFocus.current = false;
            event.preventDefault();
          }}
        >
          {onOpen && kind !== "dir" ? (
            <ContextMenuItem onSelect={() => onOpen(node.path)}>
              <CodeIcon />
              {labels.open}
            </ContextMenuItem>
          ) : null}
          {onCreateFile ? (
            <ContextMenuItem onSelect={() => startCreate(node, "file")}>
              <FilePlusIcon />
              {labels.newFile}
            </ContextMenuItem>
          ) : null}
          {onCreateFolder ? (
            <ContextMenuItem onSelect={() => startCreate(node, "dir")}>
              <FolderPlusIcon />
              {labels.newFolder}
            </ContextMenuItem>
          ) : null}
          {onRename ? (
            <ContextMenuItem onSelect={() => openDraft({ kind: "rename", path: node.path })}>
              <PencilIcon />
              {labels.rename}
              <ContextMenuShortcut>F2</ContextMenuShortcut>
            </ContextMenuItem>
          ) : null}
          {onCopyPath ? (
            <ContextMenuItem onSelect={() => onCopyPath(node.path)}>
              <ClipboardCopyIcon />
              {labels.copyPath}
            </ContextMenuItem>
          ) : null}
          {menuItems?.(node)}
          {onDelete ? (
            <>
              <ContextMenuSeparator />
              <ContextMenuItem variant="destructive" onSelect={() => onDelete(node.path)}>
                <Trash2Icon />
                {labels.delete}
                <ContextMenuShortcut>Del</ContextMenuShortcut>
              </ContextMenuItem>
            </>
          ) : null}
        </ContextMenuContent>
      </ContextMenu>
    );
    return (
      <TreeItem
        key={node.path}
        id={node.path}
        textValue={name}
        disabled={node.disabled}
        hasChildren={kind === "dir"}
        row={row}
      >
        {kind === "dir" ? (
          <>
            {createRow(node.path)}
            {node.children?.map(renderNode)}
          </>
        ) : null}
      </TreeItem>
    );
  };

  return (
    <Tree
      aria-label={labels.tree}
      data-slot="file-tree"
      expanded={expanded}
      onExpandedChange={setExpanded}
      onAction={(id) => {
        const node = byPath.get(id);
        if (node && kindOf(node) !== "dir") onOpen?.(id);
      }}
      onKeyDown={handleKeyDown}
      {...effectProps(effect)}
      className={cn("min-h-0 min-w-0", effectClass(fx), className)}
      onDragOver={(event) => {
        if (!onMove || !dragged.current || parentOf(dragged.current) === "") return;
        event.preventDefault();
        setDropTarget("");
      }}
      onDrop={(event) => {
        const from = dragged.current;
        if (!onMove || !from) return;
        event.preventDefault();
        setDropTarget(null);
        onMove(from, "");
      }}
      {...props}
    >
      {createRow("")}
      {files.map(renderNode)}
    </Tree>
  );
}

export { FileTree };
