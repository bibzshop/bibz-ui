"use client";

/**
 * File manager — folders and files as a grid or a list: breadcrumb, search, sort, several at once with an
 * action bar, files dropped anywhere on it, and a sheet that shows one. It draws what it is given and
 * says what was asked: the app owns the files.
 *
 *   <FileManager items={items} onUpload={(files, folderId) => …} onDelete={(ids) => …} />
 *
 * Props: `items` (`FileItem[]`, flat, `parentId` says where), `rootLabel`, `folder` / `defaultFolder` /
 * `onFolderChange` (`null` is the root), `view` / `defaultView` / `onViewChange` (`grid` | `list`),
 * `onUpload(files, folderId)`, `onCreateFolder(folderId)`, `onDownload(ids)`, `onMove(ids, folderId)`,
 * `onDelete(ids)`, `accept`, `loading`, `error` with `onRetry`, `locale`. An action without its callback
 * is not shown. An item with `progress` (0–100) is on its way; with `error`, it failed.
 * Keys: arrows move, Enter opens, Space selects, ⌘A selects all, Delete deletes, Alt ↑ goes up,
 * Escape empties the selection. Shift extends a selection.
 * Parts: FileManager, FileThumbnail (a drawing of its kind when there is no picture), FileKindIcon.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { ActionBar, ActionBarSeparator } from "@/registry/base/ui/action-bar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/base/ui/breadcrumb";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "@/registry/base/ui/description-list";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { formatBytes } from "@/registry/base/ui/file-upload";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Progress } from "@/registry/base/ui/progress";
import { RelativeTime } from "@/registry/base/ui/relative-time";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/registry/base/ui/sheet";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import {
  ArrowUpDown,
  Download,
  FileArchive,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideoCamera,
  Folder,
  FolderInput,
  FolderPlus,
  LayoutGrid,
  List,
  Music,
  Play,
  Trash2,
  TriangleAlert,
  Upload,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type FileKind = "folder" | "image" | "document" | "sheet" | "code" | "audio" | "video" | "archive";
export interface FileItem {
  id: string;
  name: string;
  kind: FileKind;
  /** The folder it is in; `null` at the root. */
  parentId: string | null;
  /** Bytes. */
  size?: number;
  updatedAt: Date;
  owner?: string;
  /** A picture; without it, a drawing of the kind. */
  thumbnail?: React.ReactNode;
  /** 0 to 100 while it uploads. */
  progress?: number;
  /** Why the upload failed. */
  error?: string;
}

const KINDS: Record<FileKind, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  folder: { label: "Folder", icon: Folder },
  image: { label: "Image", icon: FileImage },
  document: { label: "Document", icon: FileText },
  sheet: { label: "Spreadsheet", icon: FileSpreadsheet },
  code: { label: "Code", icon: FileCode },
  audio: { label: "Audio", icon: Music },
  video: { label: "Video", icon: FileVideoCamera },
  archive: { label: "Archive", icon: FileArchive },
};

export function FileKindIcon({ kind, className }: { kind: FileKind; className?: string }) {
  const Icon = KINDS[kind].icon;
  return <Icon aria-hidden className={cn("size-4 shrink-0 text-muted-foreground", className)} />;
}

/** Small steady numbers out of a name, so each drawing differs and none changes. */
function pattern(name: string, count: number) {
  let seed = 7;
  for (const char of name) seed = (seed * 31 + char.charCodeAt(0)) % 9973;
  return Array.from({ length: count }, (_, i) => ((seed * (i + 3) * 17) % 97) / 97);
}

/** A sheet of paper comes up a little when its tile is under the hand. */
const PEEK =
  "transition-[translate] duration-(--nerve-release) ease-(--nerve-ease-release) group-hover/tile:-translate-y-1 motion-reduced:transition-none motion-reduced:group-hover/tile:translate-y-0";

const playMark = (
  <span className="flex size-10 items-center justify-center rounded-pill bg-inverse text-inverse-foreground shadow-overlay">
    <Play className="size-4 translate-x-px fill-current" />
  </span>
);

/** What a file looks like from afar: its picture, or lines, cells, code or a wave. */
export function FileThumbnail({ item, className, ...props }: React.ComponentProps<"div"> & { item: FileItem }) {
  const n = pattern(item.name, 28);
  const line = "h-[3px] rounded-full";
  let drawing: React.ReactNode;
  if (item.thumbnail) drawing = item.thumbnail;
  else if (item.kind === "document")
    drawing = (
      <div
        className={cn(
          "mx-auto mt-[9%] flex h-full w-[58%] flex-col gap-[7px] rounded-t-sm border border-line bg-surface-raised px-[9%] pt-[11%] shadow-(--surface-raised-shadow)",
          PEEK,
        )}
      >
        <span className={cn(line, "mb-1 h-[5px] w-1/2 bg-foreground/60")} />
        {n.slice(0, 9).map((v, i) => (
          <span
            key={i}
            className={cn(line, "bg-foreground/20")}
            style={{ width: `${i % 4 === 3 ? 40 : 78 + v * 22}%` }}
          />
        ))}
      </div>
    );
  else if (item.kind === "sheet")
    drawing = (
      <div
        className={cn(
          "mt-[12%] ml-[12%] grid grid-cols-4 gap-px overflow-hidden rounded-tl-sm border border-line bg-line shadow-(--surface-raised-shadow)",
          PEEK,
        )}
      >
        {[...n, ...n].slice(0, 40).map((v, i) => (
          <span
            key={i}
            className={cn(
              "flex h-4 items-center px-1.5",
              i < 4 ? "bg-[color-mix(in_oklab,var(--success)_22%,var(--surface-page))]" : "bg-surface-raised",
            )}
          >
            <span
              className={cn(line, i < 4 ? "bg-foreground/50" : "bg-foreground/20")}
              style={{ width: `${35 + v * 55}%` }}
            />
          </span>
        ))}
      </div>
    );
  else if (item.kind === "code")
    drawing = (
      <div className="flex flex-col gap-[7px] px-[14%] pt-[13%]">
        {n.slice(0, 10).map((v, i) => (
          <span key={i} className="flex gap-1.5" style={{ paddingLeft: `${[0, 10, 20, 20, 10, 0][i % 6]}%` }}>
            <span className={cn(line, i % 3 ? "bg-chart-1" : "bg-chart-4")} style={{ width: `${12 + v * 14}%` }} />
            <span className={cn(line, "bg-foreground/25")} style={{ width: `${18 + v * 40}%` }} />
          </span>
        ))}
      </div>
    );
  else if (item.kind === "audio")
    drawing = (
      <div className="flex h-full items-center justify-center gap-[3px]">
        {n.map((v, i) => (
          <span
            key={i}
            className="w-[3px] rounded-full bg-chart-3"
            style={{ height: `${10 + v * 46 * Math.sin(((i + 1) / 29) * Math.PI) + 4}%` }}
          />
        ))}
      </div>
    );
  else
    drawing = (
      <div className="flex h-full items-center justify-center">
        {item.kind === "video" ? playMark : <FileKindIcon kind={item.kind} className="size-8" />}
      </div>
    );
  return (
    <div
      aria-hidden
      data-slot="file-thumbnail"
      className={cn(
        "relative aspect-[4/3] w-full overflow-hidden rounded-(--card-radius) bg-surface-sunken *:data-[slot=picture]:size-full [&_img]:size-full [&_img]:object-cover *:[svg]:size-full",
        className,
      )}
      {...props}
    >
      {drawing}
      {item.kind === "video" && item.thumbnail ? (
        <div className="absolute inset-0 flex items-center justify-center">{playMark}</div>
      ) : null}
    </div>
  );
}

type Sort = "name" | "updated" | "size";
const SORTS: { value: Sort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "updated", label: "Last changed" },
  { value: "size", label: "Size" },
];
const order: Record<Sort, (a: FileItem, b: FileItem) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
  updated: (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
  size: (a, b) => (b.size ?? 0) - (a.size ?? 0),
};

export interface FileManagerProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  items: FileItem[];
  rootLabel?: string;
  /** The folder on screen; `null` is the root. */
  folder?: string | null;
  defaultFolder?: string | null;
  onFolderChange?: (id: string | null) => void;
  view?: "grid" | "list";
  defaultView?: "grid" | "list";
  onViewChange?: (view: "grid" | "list") => void;
  onUpload?: (files: File[], folderId: string | null) => void;
  onCreateFolder?: (parentId: string | null) => void;
  onDownload?: (ids: string[]) => void;
  onMove?: (ids: string[], folderId: string | null) => void;
  onDelete?: (ids: string[]) => void;
  /** As the native input's: `image/*,.pdf`. */
  accept?: string;
  loading?: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  locale?: string;
}

export function FileManager({
  items,
  rootLabel = "Files",
  folder: folderProp,
  defaultFolder = null,
  onFolderChange,
  view: viewProp,
  defaultView = "grid",
  onViewChange,
  onUpload,
  onCreateFolder,
  onDownload,
  onMove,
  onDelete,
  accept,
  loading = false,
  error,
  onRetry,
  locale,
  className,
  ...props
}: FileManagerProps) {
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const [folder, setFolder] = useControllableState({
    value: folderProp,
    defaultValue: defaultFolder,
    onChange: onFolderChange,
  });
  const [view, setView] = useControllableState({ value: viewProp, defaultValue: defaultView, onChange: onViewChange });
  const [sort, setSort] = React.useState<Sort>("name");
  const [query, setQuery] = React.useState("");
  const [picked, setPicked] = React.useState<string[]>([]);
  const [previewId, setPreviewId] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [dropping, setDropping] = React.useState(false);
  const anchor = React.useRef<string | null>(null);
  const depth = React.useRef(0);

  const byId = React.useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  /** From the root down to `id`. A loop in the data (a folder inside itself) stops at the first repeat. */
  const pathOf = (id: string | null) => {
    const chain: FileItem[] = [];
    for (let at = id ? byId.get(id) : undefined; at && !chain.includes(at); at = byId.get(at.parentId ?? "")) {
      chain.unshift(at);
    }
    return chain;
  };
  const path = pathOf(folder);
  const words = query.trim().toLowerCase();
  // A search looks everywhere, not only in the folder on screen.
  const visible = items
    .filter((item) => (words ? item.name.toLowerCase().includes(words) : item.parentId === folder))
    .sort((a, b) => Number(b.kind === "folder") - Number(a.kind === "folder") || order[sort](a, b));
  const folders = visible.filter((item) => item.kind === "folder");
  const files = visible.filter((item) => item.kind !== "folder");
  const selected = picked.filter((id) => visible.some((item) => item.id === id));
  const preview = previewId ? byId.get(previewId) : undefined;
  const here = path.at(-1)?.name ?? rootLabel;

  const go = (id: string | null) => {
    setFolder(id);
    setPicked([]);
    setQuery("");
  };
  const open = (item: FileItem) => {
    if (item.kind === "folder") return go(item.id);
    setPreviewId(item.id);
    setPreviewOpen(true);
  };
  const pick = (id: string, extend = false) => {
    const ids = visible.map((item) => item.id);
    if (extend && anchor.current) {
      const [a, b] = [ids.indexOf(anchor.current), ids.indexOf(id)].sort((x, y) => x - y);
      if (a !== undefined && b !== undefined && a >= 0) {
        setPicked((all) => [...new Set([...all, ...ids.slice(a, b + 1)])]);
        return;
      }
    }
    anchor.current = id;
    setPicked((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));
  };
  const remove = (ids: string[]) => {
    onDelete?.(ids);
    setPicked([]);
    setPreviewOpen(false);
  };
  const upload = (list: FileList | null) => {
    if (list?.length) onUpload?.([...list], folder);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-file]");
    if (event.altKey && event.key === "ArrowUp" && folder) {
      event.preventDefault();
      return go(path.at(-2)?.id ?? null);
    }
    if (!cell) return;
    const id = cell.dataset.file as string;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      return setPicked(visible.map((item) => item.id));
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === " ") {
      event.preventDefault();
      return pick(id, event.shiftKey);
    }
    if ((event.key === "Delete" || event.key === "Backspace") && onDelete && selected.length) {
      event.preventDefault();
      return remove(selected);
    }
    const cells = [...(root?.querySelectorAll<HTMLElement>("[data-file]") ?? [])];
    const at = cells.indexOf(cell);
    const box = cell.getBoundingClientRect();
    // Up and down go to the nearest cell of the row above or below, whatever the number of columns.
    const vertical = (sign: 1 | -1) => {
      const rows = cells
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => (r.top - box.top) * sign > 8)
        .sort((a, b) => (a.r.top - b.r.top) * sign || Math.abs(a.r.left - box.left) - Math.abs(b.r.left - box.left));
      return rows[0]?.el;
    };
    const next = {
      ArrowRight: cells[at + 1],
      ArrowLeft: cells[at - 1],
      ArrowDown: vertical(1),
      ArrowUp: vertical(-1),
      Home: cells[0],
      End: cells.at(-1),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    next.focus();
    if (event.shiftKey && next.dataset.file) pick(next.dataset.file, true);
  };

  const box = (item: FileItem, extra?: string) => (
    <Checkbox
      aria-label={`Select ${item.name}`}
      checked={selected.includes(item.id)}
      onClick={(event) => {
        event.preventDefault();
        pick(item.id, event.shiftKey);
      }}
      className={extra}
    />
  );
  const activate = (item: FileItem) => (event: React.MouseEvent) =>
    event.metaKey || event.ctrlKey || event.shiftKey ? pick(item.id, event.shiftKey) : open(item);
  const reveal = cn(
    "transition-opacity duration-fast group-hover/file:opacity-100 group-focus-within/file:opacity-100 pointer-coarse:opacity-100",
    selected.length ? "opacity-100" : "opacity-0",
  );
  const inside = (id: string) => items.filter((item) => item.parentId === id).length;
  const itemsIn = (id: string) => `${inside(id)} ${inside(id) === 1 ? "item" : "items"}`;
  const meta = (item: FileItem) =>
    item.error ? (
      <span className="text-destructive">{item.error}</span>
    ) : item.progress !== undefined ? (
      `Uploading, ${Math.round(item.progress)}%`
    ) : (
      <>
        {item.size !== undefined ? `${formatBytes(item.size, locale)} · ` : null}
        <RelativeTime date={item.updatedAt} locale={locale} format="short" maxDays={6} />
      </>
    );
  const tab = (item: FileItem) => (item.id === visible[0]?.id ? 0 : -1);

  return (
    <div
      ref={setRoot}
      data-slot="file-manager"
      onKeyDown={onKeyDown}
      onDragEnter={(event) => {
        if (!onUpload || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        depth.current += 1;
        setDropping(true);
      }}
      onDragOver={(event) => {
        if (onUpload && event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDropping(false);
      }}
      onDrop={(event) => {
        if (!onUpload) return;
        event.preventDefault();
        depth.current = 0;
        setDropping(false);
        upload(event.dataTransfer.files);
      }}
      className={cn(
        "@container/files relative flex size-full min-h-[30rem] flex-col overflow-hidden text-foreground",
        className,
      )}
      {...props}
    >
      <header className="grid gap-3 border-b border-line px-4 py-3 @3xl/files:px-6">
        <div className="flex min-h-9 items-center gap-2">
          <Breadcrumb className="min-w-0 flex-1">
            <BreadcrumbList className="flex-nowrap">
              {[null, ...path].map((item, i, all) => {
                const last = i === all.length - 1;
                // A narrow screen keeps the folder and the one above.
                const far = i < all.length - 2 && "hidden @2xl/files:inline-flex";
                return (
                  <React.Fragment key={item?.id ?? "root"}>
                    <BreadcrumbItem className={cn("min-w-0", far)}>
                      {last ? (
                        <BreadcrumbPage className="type-display truncate text-lg font-heading">
                          {item?.name ?? rootLabel}
                        </BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <button
                            type="button"
                            onClick={() => go(item?.id ?? null)}
                            className="cursor-pointer truncate text-base"
                          >
                            {item?.name ?? rootLabel}
                          </button>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {last ? null : <BreadcrumbSeparator className={cn(far)} />}
                  </React.Fragment>
                );
              })}
            </BreadcrumbList>
          </Breadcrumb>
          {onCreateFolder ? (
            <IconButton label="New folder" onClick={() => onCreateFolder(folder)}>
              <FolderPlus />
            </IconButton>
          ) : null}
          {onUpload ? (
            <>
              <input
                ref={input}
                type="file"
                multiple
                hidden
                accept={accept}
                onChange={(event) => {
                  upload(event.target.files);
                  event.target.value = "";
                }}
              />
              <Button onClick={() => input.current?.click()}>
                <Upload /> Upload
              </Button>
            </>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <SearchInput
            size="sm"
            className="min-w-0 flex-1 @2xl/files:max-w-72"
            aria-label="Search files"
            placeholder="Search files"
            value={query}
            onValueChange={setQuery}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="@2xl/files:ml-auto"
                aria-label={`Sort: ${SORTS.find((s) => s.value === sort)?.label}`}
              >
                <ArrowUpDown />
                <span className="hidden @xl/files:inline">{SORTS.find((s) => s.value === sort)?.label}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={sort} onValueChange={(value) => setSort(value as Sort)}>
                {SORTS.map((item) => (
                  <DropdownMenuRadioItem key={item.value} value={item.value}>
                    {item.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <SegmentedControl
            label="View"
            size="sm"
            iconOnly
            value={view}
            onValueChange={setView}
            options={[
              { value: "grid", label: "Grid", icon: <LayoutGrid /> },
              { value: "list", label: "List", icon: <List /> },
            ]}
          />
        </div>
      </header>

      <div
        aria-busy={loading || undefined}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 @3xl/files:px-6",
          selected.length && "pb-20",
        )}
      >
        {error ? (
          <Empty role="alert" className="h-full">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <TriangleAlert />
              </EmptyMedia>
              <EmptyTitle>These files did not load</EmptyTitle>
              <EmptyDescription>{error}</EmptyDescription>
            </EmptyHeader>
            {onRetry ? (
              <EmptyContent>
                <Button variant="outline" onClick={onRetry}>
                  Try again
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 @2xl/files:grid-cols-3 @4xl/files:grid-cols-4 @6xl/files:grid-cols-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="grid gap-2">
                <Skeleton className="aspect-[4/3] h-auto w-full rounded-(--card-radius)" />
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <Empty className="h-full">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Folder />
              </EmptyMedia>
              <EmptyTitle>{words ? "No file by that name" : `${here} is empty`}</EmptyTitle>
              <EmptyDescription>
                {words ? `Nothing matches “${query.trim()}”, in any folder.` : "Drop files anywhere here to add them."}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {words ? (
                <Button variant="outline" onClick={() => setQuery("")}>
                  Clear the search
                </Button>
              ) : onUpload ? (
                <Button variant="outline" onClick={() => input.current?.click()}>
                  Choose files
                </Button>
              ) : null}
            </EmptyContent>
          </Empty>
        ) : view === "grid" ? (
          <div className="grid gap-6">
            {folders.length ? (
              <ul
                aria-label="Folders"
                className="grid grid-cols-2 gap-2 @2xl/files:grid-cols-3 @4xl/files:grid-cols-4 @6xl/files:grid-cols-5 @2xl/files:gap-3"
              >
                {folders.map((item) => (
                  <li
                    key={item.id}
                    className={cn(
                      "group/file relative rounded-(--card-radius) border border-line bg-card surface-card shadow-(--card-shadow) transition-[background-color,border-color] duration-fast",
                      selected.includes(item.id)
                        ? "border-primary bg-[color-mix(in_oklab,var(--primary)_8%,var(--card))]"
                        : "hover:border-line-strong",
                    )}
                  >
                    <button
                      type="button"
                      data-file={item.id}
                      tabIndex={tab(item)}
                      onClick={activate(item)}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-[inherit] py-2.5 pr-9 pl-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Folder aria-hidden className="size-5 shrink-0 text-primary" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{item.name}</span>
                        <span className="block text-xs text-muted-foreground tabular-nums">{itemsIn(item.id)}</span>
                      </span>
                    </button>
                    {box(item, cn("absolute top-1/2 right-3 -translate-y-1/2", reveal))}
                  </li>
                ))}
              </ul>
            ) : null}
            {files.length ? (
              <ul
                aria-label="Files"
                className="grid grid-cols-2 gap-x-4 gap-y-6 @2xl/files:grid-cols-3 @4xl/files:grid-cols-4 @6xl/files:grid-cols-5"
              >
                {files.map((item) => {
                  const on = selected.includes(item.id);
                  const busy = item.progress !== undefined && !item.error;
                  return (
                    <li key={item.id} className="group/file relative min-w-0">
                      <button
                        type="button"
                        data-file={item.id}
                        tabIndex={tab(item)}
                        onClick={activate(item)}
                        className="group/tile grid w-full cursor-pointer gap-2 rounded-(--card-radius) text-left outline-none"
                      >
                        <FileThumbnail
                          item={item}
                          className={cn(
                            "ring-1 ring-line transition-shadow duration-fast ring-inset after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-line after:ring-inset group-hover/tile:after:ring-line-strong group-focus-visible/tile:ring-0 group-focus-visible/tile:after:ring-2 group-focus-visible/tile:after:ring-ring",
                            on &&
                              "after:bg-primary/10 after:ring-2 after:ring-primary group-hover/tile:after:ring-primary",
                            busy && "*:opacity-40",
                          )}
                        />
                        <span className="min-w-0 text-sm">
                          <span className="block truncate font-medium">{item.name}</span>
                          <span className="block truncate text-xs text-muted-foreground tabular-nums">
                            {meta(item)}
                          </span>
                        </span>
                      </button>
                      {busy ? (
                        <Progress
                          size="sm"
                          value={item.progress}
                          aria-label={`Uploading ${item.name}`}
                          className="absolute inset-x-3 top-3 w-auto"
                        />
                      ) : (
                        box(item, cn("absolute top-2.5 left-2.5 not-data-[state=checked]:bg-background", reveal))
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all"
                    checked={selected.length === visible.length ? true : selected.length ? "indeterminate" : false}
                    onCheckedChange={(on) => setPicked(on === true ? visible.map((item) => item.id) : [])}
                  />
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden text-right @xl/files:table-cell">Size</TableHead>
                <TableHead className="hidden @2xl/files:table-cell">Changed</TableHead>
                <TableHead className="hidden @4xl/files:table-cell">Owner</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((item) => (
                <TableRow key={item.id} data-state={selected.includes(item.id) ? "selected" : undefined}>
                  <TableCell>{box(item)}</TableCell>
                  <TableCell className="w-full max-w-0">
                    <button
                      type="button"
                      data-file={item.id}
                      tabIndex={tab(item)}
                      onClick={activate(item)}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <FileKindIcon
                        kind={item.kind}
                        className={cn(item.kind === "folder" && "fill-primary/15 text-primary")}
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{item.name}</span>
                        <span className="block truncate text-xs text-muted-foreground @2xl/files:hidden">
                          {item.kind === "folder" ? itemsIn(item.id) : meta(item)}
                        </span>
                      </span>
                    </button>
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground tabular-nums @xl/files:table-cell">
                    {item.kind === "folder"
                      ? itemsIn(item.id)
                      : item.size !== undefined
                        ? formatBytes(item.size, locale)
                        : "–"}
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground @2xl/files:table-cell">
                    {item.error || item.progress !== undefined ? (
                      meta(item)
                    ) : (
                      <RelativeTime date={item.updatedAt} locale={locale} maxDays={6} />
                    )}
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground @4xl/files:table-cell">
                    {item.owner}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <ActionBar position="absolute" count={selected.length} onClear={() => setPicked([])} closeOnEscape={!previewOpen}>
        {onDownload ? (
          <Button size="sm" variant="ghost" onClick={() => onDownload(selected)}>
            <Download /> <span className="max-sm:sr-only">Download</span>
          </Button>
        ) : null}
        {onMove ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                <FolderInput /> <span className="max-sm:sr-only">Move</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" side="top" className="max-h-72 overflow-y-auto">
              {[{ id: null, name: rootLabel }, ...items.filter((item) => item.kind === "folder")]
                // Never into itself, nor into a folder it holds.
                .filter((item) => item.id !== folder && !pathOf(item.id).some((at) => selected.includes(at.id)))
                .map((item) => (
                  <DropdownMenuItem
                    key={item.id ?? "root"}
                    onSelect={() => {
                      onMove(selected, item.id);
                      setPicked([]);
                    }}
                  >
                    <Folder /> {item.name}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {onDelete ? (
          <>
            <ActionBarSeparator />
            <IconButton label="Delete" size="sm" onClick={() => remove(selected)}>
              <Trash2 />
            </IconButton>
          </>
        ) : null}
      </ActionBar>

      {dropping ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-2 z-30 flex animate-in items-center justify-center rounded-(--card-radius) border-2 border-dashed border-primary bg-background/85 fade-in-0"
        >
          <p className="m-0 flex items-center gap-2.5 rounded-(--overlay-radius) border border-line bg-popover surface-overlay px-4 py-3 text-sm font-medium">
            <Upload className="size-4 text-primary" /> Drop to add to {here}
          </p>
        </div>
      ) : null}

      <Sheet open={previewOpen && Boolean(preview)} onOpenChange={setPreviewOpen} container={root}>
        {preview ? (
          <SheetContent
            onCloseAutoFocus={(event) => {
              // It was opened by a cell, not by a trigger: the focus goes back there.
              event.preventDefault();
              const cell =
                root?.querySelector<HTMLElement>(`[data-file="${CSS.escape(preview.id)}"]`) ??
                root?.querySelector<HTMLElement>("[data-file]");
              cell?.focus();
            }}
          >
            <SheetHeader>
              <SheetTitle className="break-words">{preview.name}</SheetTitle>
              <SheetDescription>
                {KINDS[preview.kind].label}
                {preview.size !== undefined ? `, ${formatBytes(preview.size, locale)}` : null}
              </SheetDescription>
            </SheetHeader>
            <SheetBody>
              <div className="flex flex-col gap-5">
                <FileThumbnail item={preview} className="shrink-0 border border-line" />
                <DescriptionList size="sm">
                  <DescriptionItem>
                    <DescriptionTerm>Changed</DescriptionTerm>
                    <DescriptionDetails>
                      <RelativeTime date={preview.updatedAt} locale={locale} />
                    </DescriptionDetails>
                  </DescriptionItem>
                  {preview.owner ? (
                    <DescriptionItem>
                      <DescriptionTerm>Owner</DescriptionTerm>
                      <DescriptionDetails>{preview.owner}</DescriptionDetails>
                    </DescriptionItem>
                  ) : null}
                  <DescriptionItem>
                    <DescriptionTerm>In</DescriptionTerm>
                    <DescriptionDetails>
                      {preview.parentId ? byId.get(preview.parentId)?.name : rootLabel}
                    </DescriptionDetails>
                  </DescriptionItem>
                </DescriptionList>
              </div>
            </SheetBody>
            {onDownload || onDelete ? (
              <SheetFooter>
                {onDownload ? (
                  <Button onClick={() => onDownload([preview.id])}>
                    <Download /> Download
                  </Button>
                ) : null}
                {onDelete ? (
                  <Button variant="outline" onClick={() => remove([preview.id])}>
                    Delete
                  </Button>
                ) : null}
              </SheetFooter>
            ) : null}
          </SheetContent>
        ) : null}
      </Sheet>
    </div>
  );
}
