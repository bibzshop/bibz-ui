"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
/**
 * FileUpload — a dropzone and a file list: drag and drop, click (or Enter) to
 * browse, `accept` and `maxSize` checks with error states, image thumbnails,
 * per-file progress and remove. Uploading is the app's job: it reads `files`
 * and writes back each entry's `progress` and `status`.
 *
 * Props: `files` / `defaultFiles` / `onFilesChange` (`FileUploadEntry[]`:
 * `{ id, file, progress?, status?: "idle" | "uploading" | "done" | "error", error? }`),
 * `onFilesAdd(entries)` (the accepted new ones: start uploads here),
 * `accept` (as the input's: `image/*,.pdf`), `maxSize` (bytes), `maxFiles`,
 * `multiple` (default true), `disabled`, `locale` (file sizes), `messages` (`type`, `size`, `count`).
 * A refused file joins the list with `status: "error"` and its reason, so
 * the user sees why; skip those when uploading.
 *
 * `layout` (on FileUpload or FileUploadList): `list` (rows with name, size
 * and progress; the default), `stack` (a deck of cards that fans out on hover
 * or focus, with a count badge) or `row` (overlapping square thumbnails that
 * spread on hover or focus, "+N" past `max`). FileUploadList's `max` (default
 * 5): tiles shown in a row before "+N", cards drawn in a deck.
 *
 * Parts: FileUpload, FileUploadDropzone, FileUploadTrigger (`asChild`),
 * FileUploadList, FileUploadItem (a list row), FileUploadTile (a stack card or
 * row thumbnail), FileUploadItemPreview (its children replace the file icon),
 * FileUploadItemMetadata, FileUploadItemProgress, FileUploadItemRemove,
 * `useFileUpload()`, `formatBytes()`. Without children: dropzone and list.
 *
 *   <FileUpload accept="image/*" maxSize={5_000_000} files={files} onFilesChange={setFiles} onFilesAdd={upload} />
 *   <FileUpload layout="stack" accept="image/*" files={files} onFilesChange={setFiles} />
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";

import { Button } from "@/registry/base/ui/button";
import { Progress } from "@/registry/base/ui/progress";
import { ChevronLeft, CircleAlert, CircleCheck, File as FileIcon, Upload, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type FileUploadStatus = "idle" | "uploading" | "done" | "error";

/** How the selected files are shown: rows, a deck of cards, or a line of thumbnails. */
export type FileUploadLayout = "list" | "stack" | "row";

export interface FileUploadEntry {
  id: string;
  file: File;
  /** 0–100. */
  progress?: number;
  status?: FileUploadStatus;
  error?: string;
}

export interface FileUploadMessages {
  type?(file: File, accept: string): string;
  size?(file: File, maxSize: number): string;
  count?(maxFiles: number): string;
}

export interface FileUploadProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  files?: FileUploadEntry[];
  defaultFiles?: FileUploadEntry[];
  onFilesChange?(files: FileUploadEntry[]): void;
  onFilesAdd?(added: FileUploadEntry[]): void;
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  messages?: FileUploadMessages;
  /** The default list's layout; a FileUploadList's own `layout` wins. Default `list`. */
  layout?: FileUploadLayout;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  name?: string;
  /** Formats the file sizes; the browser's language by default. */
  locale?: string;
}

interface FileUploadContextValue {
  files: FileUploadEntry[];
  addFiles(list: FileList | readonly File[]): void;
  removeFile(id: string): void;
  openDialog(): void;
  dragging: boolean;
  setDragging(dragging: boolean): void;
  props: FileUploadProps;
  inputId: string;
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(null);

function useFileUpload() {
  const context = React.useContext(FileUploadContext);
  if (!context) throw new Error("FileUpload parts must be inside <FileUpload>.");
  return context;
}

/** `512 B`, `1.2 MB`, with `Intl` for the number. */
function formatBytes(bytes: number, locale?: string) {
  if (bytes < 1000) return `${new Intl.NumberFormat(locale).format(bytes)} B`;
  const units = ["kilobyte", "megabyte", "gigabyte", "terabyte"] as const;
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: units[unit],
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Does `file` match an `accept` list (`image/*,.pdf,application/json`)? */
function accepts(file: File, accept: string) {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .some((token) =>
      token.startsWith(".")
        ? name.endsWith(token)
        : token.endsWith("/*")
          ? type.startsWith(token.slice(0, -1))
          : type === token,
    );
}

let sequence = 0;
function entryId(file: File) {
  sequence += 1;
  return `${file.name}-${file.size}-${file.lastModified}-${sequence}`;
}

function FileUpload({
  files: filesProp,
  defaultFiles = [],
  onFilesChange,
  onFilesAdd,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled = false,
  messages,
  layout,
  effect,
  name,
  locale,
  className,
  children,
  ...props
}: FileUploadProps) {
  const [files, setFiles] = useControllableState({
    value: filesProp,
    defaultValue: defaultFiles,
    onChange: onFilesChange,
  });
  const [dragging, setDragging] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const inputId = React.useId();

  const addFiles = (list: FileList | readonly File[]) => {
    if (disabled) return;
    const incoming = Array.from(list).slice(0, multiple ? undefined : 1);
    const kept = multiple ? files : [];
    let room =
      maxFiles === undefined ? Number.POSITIVE_INFINITY : maxFiles - kept.filter((f) => f.status !== "error").length;
    const added: FileUploadEntry[] = [];
    const entries = incoming.map((file): FileUploadEntry => {
      const error =
        accept && !accepts(file, accept)
          ? (messages?.type?.(file, accept) ?? `${file.name}: this type of file is not accepted.`)
          : maxSize !== undefined && file.size > maxSize
            ? (messages?.size?.(file, maxSize) ?? `${file.name} is over ${formatBytes(maxSize, locale)}.`)
            : room <= 0
              ? (messages?.count?.(maxFiles ?? 0) ?? `${maxFiles} files at most.`)
              : undefined;
      const entry: FileUploadEntry = error
        ? { id: entryId(file), file, status: "error", error }
        : { id: entryId(file), file, status: "idle", progress: 0 };
      if (!error) {
        room -= 1;
        added.push(entry);
      }
      return entry;
    });
    if (entries.length === 0) return;
    setFiles([...kept, ...entries]);
    if (added.length > 0) onFilesAdd?.(added);
  };

  const context: FileUploadContextValue = {
    files,
    addFiles,
    removeFile: (id) => setFiles(files.filter((entry) => entry.id !== id)),
    openDialog: () => {
      if (!disabled) input.current?.click();
    },
    dragging,
    setDragging,
    props: { accept, maxSize, maxFiles, multiple, disabled, messages, layout, effect, locale },
    inputId,
  };

  return (
    <FileUploadContext.Provider value={context}>
      <div
        data-slot="file-upload"
        data-disabled={disabled || undefined}
        className={cn("grid w-full gap-2", className)}
        {...props}
      >
        <input
          ref={input}
          id={inputId}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            // Lets the same file be chosen again after a remove.
            event.target.value = "";
          }}
        />
        {children ?? (
          <>
            <FileUploadDropzone />
            <FileUploadList />
          </>
        )}
      </div>
    </FileUploadContext.Provider>
  );
}

const TYPE_NAMES: Record<string, string> = {
  "image/*": "Images",
  "video/*": "Videos",
  "audio/*": "Audio",
  "text/*": "Text",
};
const readableType = (token: string) =>
  TYPE_NAMES[token] ?? (token.startsWith(".") ? token.slice(1).toUpperCase() : token);

/** The drop target; also a button that opens the file dialog (click, Enter, Space). */
function FileUploadDropzone({ className, children, ...props }: React.ComponentProps<"div">) {
  const { addFiles, openDialog, dragging, setDragging, props: root } = useFileUpload();
  const hint = [
    root.accept
      ?.split(",")
      .map((token) => readableType(token.trim()))
      .join(", "),
    root.maxSize === undefined ? undefined : `up to ${formatBytes(root.maxSize, root.locale)}`,
    root.maxFiles === undefined ? undefined : `${root.maxFiles} files max`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div
      role="button"
      tabIndex={root.disabled ? -1 : 0}
      aria-disabled={root.disabled || undefined}
      data-slot="file-upload-dropzone"
      data-dragging={dragging || undefined}
      data-fx-surface=""
      {...effectProps(root.effect)}
      onClick={openDialog}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openDialog();
        }
      }}
      onDragEnter={(event) => {
        event.preventDefault();
        if (!root.disabled) setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = root.disabled ? "none" : "copy";
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        addFiles(event.dataTransfer.files);
      }}
      className={cn(
        "group/dropzone flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-(--card-radius) border border-dashed border-line-strong bg-field/50 p-6 text-center text-sm transition-[background-color,border-color,box-shadow,scale] duration-base ease-enter outline-none motion-reduced:transition-none",
        "hover:border-line-strong hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "data-[dragging]:scale-[1.015] data-[dragging]:border-solid data-[dragging]:border-primary data-[dragging]:bg-[color-mix(in_oklab,var(--primary)_8%,var(--surface-raised))] data-[dragging]:ring-4 data-[dragging]:ring-primary/15",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
        effectClass(root.effect),
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <span className="flex size-10 items-center justify-center rounded-(--field-radius) bg-muted text-muted-foreground transition-[translate,scale,background-color,color] duration-base ease-spring group-hover/dropzone:-translate-y-0.5 group-data-[dragging]/dropzone:-translate-y-1.5 group-data-[dragging]/dropzone:scale-110 group-data-[dragging]/dropzone:bg-primary group-data-[dragging]/dropzone:text-primary-foreground motion-reduced:transition-none">
            <Upload className="size-5" aria-hidden />
          </span>
          <span className="font-medium">
            {dragging ? "Drop to add" : "Drop files here or "}
            {dragging ? null : <span className="text-primary underline underline-offset-4">browse</span>}
          </span>
          {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
        </>
      )}
    </div>
  );
}

/** A button that opens the file dialog; `asChild` for your own element. */
function FileUploadTrigger({
  asChild = false,
  onClick,
  ...props
}: React.ComponentProps<typeof Button> & { asChild?: boolean }) {
  const { openDialog, props: root } = useFileUpload();
  const Comp = asChild ? Slot : Button;
  return (
    <Comp
      // A Button keeps its own `button` slot (styles key on it).
      data-slot={asChild ? "file-upload-trigger" : undefined}
      type="button"
      disabled={root.disabled}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) openDialog();
      }}
      {...props}
    />
  );
}

export interface FileUploadListProps extends React.ComponentProps<"ul"> {
  /** Defaults to FileUpload's `layout`, then `list`. */
  layout?: FileUploadLayout;
  /** `row`: thumbnails shown before "+N"; `stack`: cards drawn in the deck. Default 5. */
  max?: number;
}

function FileUploadList({ layout: layoutProp, max = 5, className, children, ...props }: FileUploadListProps) {
  const { files, props: root } = useFileUpload();
  const layout = layoutProp ?? root.layout ?? "list";
  if (files.length === 0 && children === undefined) return null;
  if (layout !== "list") {
    return (
      <FileUploadTiles layout={layout} max={Math.max(1, max)} className={className} {...props}>
        {children}
      </FileUploadTiles>
    );
  }
  return (
    <ul
      data-slot="file-upload-list"
      data-layout="list"
      aria-label="Files"
      className={cn("grid gap-2", className)}
      {...props}
    >
      {children ?? files.map((entry) => <FileUploadItem key={entry.id} entry={entry} />)}
    </ul>
  );
}

interface FileUploadListContextValue {
  layout: FileUploadLayout;
  /** Fanned out (stack) or spread (row): hovered, focused from the keyboard, or tapped. */
  open: boolean;
  max: number;
}

const FileUploadListContext = React.createContext<FileUploadListContextValue>({
  layout: "list",
  open: false,
  max: 5,
});

const focusVisible = (element: EventTarget) => {
  try {
    return element instanceof Element && element.matches(":focus-visible");
  } catch {
    return true;
  }
};

/** The `stack` and `row` lists: the open state, enter and exit, the count badge and "+N". */
function FileUploadTiles({
  layout,
  max,
  className,
  children,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}: React.ComponentProps<"ul"> & { layout: "stack" | "row"; max: number }) {
  const { files } = useFileUpload();
  const m = useMotionPreset();
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [pinned, setPinned] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const open = hovered || focused || pinned || expanded;
  const stack = layout === "stack";
  // "+1" would take the place of the one tile it hides: show it instead.
  const overflowing = !stack && children === undefined && files.length > max + 1;
  const shown = overflowing && !expanded ? files.slice(0, max) : files;
  const hidden = files.length - shown.length;

  return (
    <MotionConfig reducedMotion="user">
      <FileUploadListContext.Provider value={{ layout, open, max }}>
        <ul
          data-slot="file-upload-list"
          data-layout={layout}
          data-open={open || undefined}
          data-expanded={expanded || undefined}
          aria-label="Files"
          onPointerEnter={(event) => {
            onPointerEnter?.(event);
            if (event.pointerType === "mouse") setHovered(true);
          }}
          onPointerLeave={(event) => {
            onPointerLeave?.(event);
            if (event.pointerType === "mouse") setHovered(false);
          }}
          onPointerDown={(event) => {
            onPointerDown?.(event);
            // No hover on touch: a tap outside the buttons opens and closes.
            if (event.pointerType !== "mouse" && !(event.target as Element).closest("button")) {
              setPinned((value) => !value);
            }
          }}
          onFocus={(event) => {
            onFocus?.(event);
            if (focusVisible(event.target)) setFocused(true);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
          }}
          className={cn(
            "group/file-list relative",
            stack
              ? "mx-auto grid w-fit place-items-center px-16 pt-5 pb-8 *:col-start-1 *:row-start-1"
              : "flex items-center p-0.5 transition-[column-gap] duration-base ease-enter data-[expanded]:flex-wrap data-[expanded]:gap-y-2 data-[open]:gap-x-1.5 motion-reduced:transition-none",
            className,
          )}
          {...props}
        >
          <AnimatePresence initial={false}>
            {children ?? shown.map((entry) => <FileUploadTile key={entry.id} entry={entry} />)}
          </AnimatePresence>
          {stack && files.length >= 3 ? (
            <li
              aria-hidden
              data-slot="file-upload-count"
              className="pointer-events-none relative z-20 place-self-stretch transition-opacity duration-base ease-standard group-data-[open]/file-list:opacity-0"
            >
              <motion.span
                key={files.length}
                variants={m.variants.pop}
                initial="hidden"
                animate="visible"
                className="absolute -start-2.5 -top-2.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums ring-2 ring-background"
              >
                {files.length}
              </motion.span>
            </li>
          ) : null}
          {overflowing ? (
            <li
              data-slot="file-upload-more"
              className="-ms-4 shrink-0 transition-[margin-inline-start] duration-base ease-enter group-data-[open]/file-list:ms-0 motion-reduced:transition-none"
            >
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={expanded ? "Show fewer files" : `Show ${hidden} more files`}
                onClick={() => setExpanded((value) => !value)}
                className="press flex size-14 items-center justify-center rounded-(--field-radius) bg-muted text-sm font-medium text-muted-foreground tabular-nums ring-2 ring-background outline-none transition-[background-color,color,box-shadow] duration-fast hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {expanded ? <ChevronLeft className="size-4" aria-hidden /> : `+${hidden}`}
              </button>
            </li>
          ) : null}
        </ul>
      </FileUploadListContext.Provider>
    </MotionConfig>
  );
}

const FileUploadItemContext = React.createContext<FileUploadEntry | null>(null);

function useFileUploadItem() {
  const entry = React.useContext(FileUploadItemContext);
  if (!entry) throw new Error("FileUploadItem parts must be inside <FileUploadItem>.");
  return entry;
}

function FileUploadItem({
  entry,
  className,
  children,
  ...props
}: React.ComponentProps<"li"> & { entry: FileUploadEntry }) {
  const status = entry.status ?? "idle";
  return (
    <FileUploadItemContext.Provider value={entry}>
      <li
        data-slot="file-upload-item"
        data-status={status}
        className={cn(
          "animate-enter flex items-center gap-3 rounded-(--card-radius) border border-line bg-card surface-card p-2 pe-1.5 text-sm text-card-foreground shadow-(--card-shadow) transition-[border-color,background-color] duration-base ease-standard motion-reduced:transition-none",
          "data-[status=error]:border-destructive/50",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <FileUploadItemPreview />
            <FileUploadItemMetadata />
            <FileUploadItemRemove />
          </>
        )}
      </li>
    </FileUploadItemContext.Provider>
  );
}

/** Where a deck card rests, from the top card down. */
const DECK = [
  { r: 0, x: 0 },
  { r: -6, x: -10 },
  { r: 5, x: 9 },
  { r: -3, x: -4 },
  { r: 8, x: 6 },
] as const;

/** A stack card's pose: a loose deck at rest, a fan around a pivot below the cards when open. */
function stackPose(index: number, count: number, open: boolean, max: number) {
  if (open) {
    const spread = Math.min(count - 1, 6);
    const t = count > 1 ? index / (count - 1) - 0.5 : 0;
    return { r: t * spread * 7, x: t * spread * 26, y: Math.abs(t) * spread * 3, s: 1 };
  }
  const depth = Math.min(count - 1 - index, max - 1, DECK.length - 1);
  const pose = DECK[depth] ?? DECK[0];
  return { r: pose.r, x: pose.x, y: -depth * 4, s: 1 - depth * 0.04 };
}

const extensionOf = (file: File) => {
  const dot = file.name.lastIndexOf(".");
  return (dot > 0 ? file.name.slice(dot + 1) : (file.type.split("/")[1] ?? "file")).slice(0, 4);
};

const TILE_CLASS = {
  stack: cn(
    "size-32 rounded-(--card-radius) border border-line bg-surface-raised p-1.5 shadow-(--card-shadow)",
    "origin-[50%_160%] [rotate:var(--tile-r)] [scale:var(--tile-s)] [translate:var(--tile-x)_calc(var(--tile-y)+var(--tile-lift,0px))]",
    "transition-[rotate,translate,scale,border-color] duration-slow ease-enter motion-reduced:transition-none",
    "hover:z-10 focus-within:z-10 group-data-[open]/file-list:hover:[--tile-lift:calc(var(--motion-distance)*-2.5)] group-data-[open]/file-list:focus-within:[--tile-lift:calc(var(--motion-distance)*-2.5)]",
    "data-[status=error]:border-destructive/60",
  ),
  row: cn(
    "-ms-4 size-14 rounded-(--field-radius) bg-muted ring-2 ring-background first:ms-0 group-data-[open]/file-list:ms-0",
    "transition-[margin-inline-start,box-shadow] duration-base ease-enter motion-reduced:transition-none",
    "hover:z-10 focus-within:z-10 data-[status=error]:ring-destructive/70",
  ),
};

/**
 * One file as a card (`stack`) or a square thumbnail (`row`), inside a
 * FileUploadList with that layout: the preview (or the file icon and its
 * extension), the status, a remove button on hover or focus, and the name,
 * size and status for screen readers. Children replace all of it.
 */
function FileUploadTile({
  entry,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"li"> & { entry: FileUploadEntry }) {
  const { files } = useFileUpload();
  const { layout, open, max } = React.useContext(FileUploadListContext);
  const m = useMotionPreset();
  const found = files.findIndex((f) => f.id === entry.id);
  // A removed tile keeps its last place while it leaves.
  const place = React.useRef({ index: found, count: files.length });
  if (found !== -1) place.current = { index: found, count: files.length };
  const { index, count } = place.current;
  const stack = layout === "stack";
  const status = entry.status ?? "idle";
  const pose = stack ? stackPose(index, count, open, max) : null;
  const vars = pose
    ? { "--tile-r": `${pose.r}deg`, "--tile-x": `${pose.x}px`, "--tile-y": `${pose.y}px`, "--tile-s": pose.s }
    : undefined;
  const presence = stack
    ? {
        initial: { opacity: 0, y: -m.distance * 4, scale: 1.04 },
        animate: { opacity: 1, y: 0, scale: 1, transition: m.spring.soft },
        exit: { opacity: 0, y: -m.distance * 3, scale: m.scaleEnter, transition: m.transition.exit },
      }
    : {
        initial: { opacity: 0, scale: 0.6 },
        animate: { opacity: 1, scale: 1, transition: m.spring.snappy },
        // Collapsing the width lets the next thumbnails slide over.
        exit: { opacity: 0, scale: 0.6, width: 0, marginInlineStart: 0, transition: m.transition.exit },
      };
  return (
    <FileUploadItemContext.Provider value={entry}>
      <motion.li
        data-slot="file-upload-tile"
        data-layout={layout}
        data-status={status}
        title={entry.error ? `${entry.file.name}: ${entry.error}` : entry.file.name}
        {...presence}
        className={cn("group/tile relative shrink-0", stack ? TILE_CLASS.stack : TILE_CLASS.row, className)}
        style={{ ...vars, ...style } as React.ComponentProps<typeof motion.li>["style"]}
        {...(props as React.ComponentProps<typeof motion.li>)}
      >
        {children ?? (
          <>
            <span
              data-slot="file-upload-tile-media"
              className={cn(
                "relative block size-full overflow-hidden",
                stack ? "rounded-[max(0px,calc(var(--card-radius)-0.375rem))]" : "rounded-[inherit]",
              )}
            >
              <FileUploadItemPreview
                aria-hidden
                className="size-full flex-col gap-1 rounded-none transition-opacity duration-base group-data-[status=error]/tile:opacity-35 group-data-[status=uploading]/tile:opacity-60"
              >
                <FileIcon className={stack ? "size-7" : "size-5"} aria-hidden />
                <span className={cn("font-semibold tracking-wide uppercase", stack ? "text-xs" : "text-2xs")}>
                  {extensionOf(entry.file)}
                </span>
                {stack ? <span className="max-w-full truncate px-2 text-2xs">{entry.file.name}</span> : null}
              </FileUploadItemPreview>
              {status === "uploading" ? (
                <FileUploadItemProgress
                  aria-hidden
                  className={cn(
                    "absolute h-1 w-auto bg-background/80",
                    stack ? "inset-x-2 bottom-2" : "inset-x-1.5 bottom-1.5",
                  )}
                />
              ) : null}
              {status === "error" ? (
                <span className="absolute inset-0 flex items-center justify-center text-destructive">
                  <CircleAlert className={stack ? "size-6" : "size-5"} aria-hidden />
                </span>
              ) : null}
              {stack && status === "done" ? (
                <span className="absolute end-1.5 bottom-1.5 flex rounded-full bg-background text-success">
                  <CircleCheck className="size-4" aria-hidden />
                </span>
              ) : null}
            </span>
            <FileUploadItemMetadata className="sr-only" />
            <FileUploadItemRemove
              className={cn(
                "absolute -end-1.5 -top-1.5 z-10 size-5 rounded-full border border-line bg-background text-foreground opacity-0 shadow-sm transition-opacity duration-fast after:absolute after:-inset-1 hover:bg-accent focus-visible:opacity-100 group-hover/tile:opacity-100",
                (open || index === count - 1) && "pointer-coarse:opacity-100",
              )}
            >
              <X className="size-3" aria-hidden />
            </FileUploadItemRemove>
          </>
        )}
      </motion.li>
    </FileUploadItemContext.Provider>
  );
}

/** A thumbnail for images; for the rest, its children or a file icon. */
function FileUploadItemPreview({ className, children, ...props }: React.ComponentProps<"span">) {
  const { file } = useFileUploadItem();
  const [url, setUrl] = React.useState<string | null>(null);
  const image = file.type.startsWith("image/");
  React.useEffect(() => {
    if (!image || typeof URL.createObjectURL !== "function") return;
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file, image]);
  return (
    <span
      data-slot="file-upload-item-preview"
      className={cn(
        // The corner of the row, less its padding.
        "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[max(0px,calc(var(--card-radius)-0.5rem))] bg-muted text-muted-foreground",
        className,
      )}
      {...props}
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        (children ?? <FileIcon className="size-5" aria-hidden />)
      )}
    </span>
  );
}

/** Name, size and status (or the error), and the progress bar while uploading. */
function FileUploadItemMetadata({ className, children, ...props }: React.ComponentProps<"div">) {
  const entry = useFileUploadItem();
  const { props: root } = useFileUpload();
  const status = entry.status ?? "idle";
  return (
    <div data-slot="file-upload-item-metadata" className={cn("grid min-w-0 flex-1 gap-0.5", className)} {...props}>
      {children ?? (
        <>
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-medium">{entry.file.name}</span>
            {status === "done" ? (
              <CircleCheck
                className="size-3.5 shrink-0 animate-in text-success duration-base ease-spring zoom-in-50 fade-in-0 motion-reduced:animate-none"
                aria-label="Uploaded"
              />
            ) : null}
            {status === "error" ? <CircleAlert className="size-3.5 shrink-0 text-destructive" aria-hidden /> : null}
          </span>
          {status === "error" ? (
            <span role="alert" className="truncate text-xs text-destructive">
              {entry.error ?? "Upload failed."}
            </span>
          ) : (
            // The bar sits on the line of the size, so a row keeps its height when it is done.
            <span className="flex h-4 items-center gap-2 text-xs text-muted-foreground tabular-nums">
              <span className="shrink-0">{formatBytes(entry.file.size, root.locale)}</span>
              {status === "uploading" ? (
                <>
                  <FileUploadItemProgress className="min-w-0 flex-1" />
                  <span className="w-8 shrink-0 text-end">{Math.round(entry.progress ?? 0)}%</span>
                </>
              ) : null}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function FileUploadItemProgress({ className, ...props }: React.ComponentProps<typeof Progress>) {
  const entry = useFileUploadItem();
  return (
    <Progress
      data-slot="file-upload-item-progress"
      value={entry.progress ?? 0}
      aria-label={`${entry.file.name} upload`}
      size="sm"
      className={className}
      {...props}
    />
  );
}

function FileUploadItemRemove({ className, children, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const entry = useFileUploadItem();
  const { removeFile } = useFileUpload();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      data-file-upload-remove=""
      aria-label={`Remove ${entry.file.name}`}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // From the keyboard (no pointer, `detail` 0): focus the next remove button, else the dropzone.
        const next = event.detail === 0 ? nextFocus(event.currentTarget) : null;
        removeFile(entry.id);
        if (next) requestAnimationFrame(() => next.focus());
      }}
      className={cn("shrink-0 text-muted-foreground", className)}
      {...props}
    >
      {children ?? <X aria-hidden />}
    </Button>
  );
}

function nextFocus(button: HTMLElement): HTMLElement | null {
  const list = button.closest('[data-slot="file-upload-list"]');
  const buttons = Array.from(list?.querySelectorAll<HTMLElement>("[data-file-upload-remove]") ?? []);
  const index = buttons.indexOf(button);
  return (
    buttons[index + 1] ??
    buttons[index - 1] ??
    button.closest('[data-slot="file-upload"]')?.querySelector<HTMLElement>('[data-slot="file-upload-dropzone"]') ??
    null
  );
}

export {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadItemRemove,
  FileUploadList,
  FileUploadTile,
  FileUploadTrigger,
  formatBytes,
  useFileUpload,
  useFileUploadItem,
};
