"use client";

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
 * `multiple` (default true), `disabled`, `messages` (`type`, `size`, `count`).
 * A refused file joins the list with `status: "error"` and its reason, so
 * the user sees why; skip those when uploading.
 *
 * Parts: FileUpload, FileUploadDropzone, FileUploadTrigger (`asChild`),
 * FileUploadList, FileUploadItem, FileUploadItemPreview,
 * FileUploadItemMetadata, FileUploadItemProgress, FileUploadItemRemove,
 * `useFileUpload()`, `formatBytes()`. Without children: dropzone and list.
 *
 *   <FileUpload accept="image/*" maxSize={5_000_000} files={files} onFilesChange={setFiles} onFilesAdd={upload} />
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";

import { Button } from "@/registry/base/ui/button";
import { Progress } from "@/registry/base/ui/progress";
import { CircleAlert, CircleCheck, File as FileIcon, Upload, X } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type FileUploadStatus = "idle" | "uploading" | "done" | "error";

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
  /** Material surface effect modifier. */
  effect?: EffectProp;
  name?: string;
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
  effect,
  name,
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
            ? (messages?.size?.(file, maxSize) ?? `${file.name} is over ${formatBytes(maxSize)}.`)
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
    props: { accept, maxSize, maxFiles, multiple, disabled, messages, effect },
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
    root.maxSize === undefined ? undefined : `up to ${formatBytes(root.maxSize)}`,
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
        "group/dropzone flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-(--card-radius) border border-dashed border-line-strong bg-field/50 p-6 text-center text-sm transition-[background-color,border-color,box-shadow,transform] duration-base ease-enter outline-none motion-reduced:transition-none",
        "hover:border-line-strong hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "data-[dragging]:scale-[1.01] data-[dragging]:border-primary data-[dragging]:bg-primary/5 data-[dragging]:ring-4 data-[dragging]:ring-primary/15",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
        effectClass(root.effect),
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <span className="flex size-10 items-center justify-center rounded-(--badge-radius) bg-muted text-muted-foreground transition-[transform,background-color,color] duration-base ease-enter group-hover/dropzone:-translate-y-0.5 group-data-[dragging]/dropzone:-translate-y-1 group-data-[dragging]/dropzone:scale-105 group-data-[dragging]/dropzone:bg-primary/15 group-data-[dragging]/dropzone:text-primary motion-reduced:transition-none">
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

function FileUploadList({ className, children, ...props }: React.ComponentProps<"ul">) {
  const { files } = useFileUpload();
  if (files.length === 0 && children === undefined) return null;
  return (
    <ul data-slot="file-upload-list" aria-label="Files" className={cn("grid gap-2", className)} {...props}>
      {children ?? files.map((entry) => <FileUploadItem key={entry.id} entry={entry} />)}
    </ul>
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
          "animate-enter flex items-center gap-3 rounded-(--card-radius) border bg-card surface-card p-2 pe-1 text-sm text-card-foreground transition-[border-color,background-color] duration-base ease-standard motion-reduced:transition-none",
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

/** A thumbnail for images, an icon for the rest. */
function FileUploadItemPreview({ className, ...props }: React.ComponentProps<"span">) {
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
        "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-(--field-radius) bg-muted text-muted-foreground",
        className,
      )}
      {...props}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <FileIcon className="size-5" aria-hidden />}
    </span>
  );
}

/** Name, size and status (or the error), and the progress bar while uploading. */
function FileUploadItemMetadata({ className, children, ...props }: React.ComponentProps<"div">) {
  const entry = useFileUploadItem();
  const status = entry.status ?? "idle";
  return (
    <div data-slot="file-upload-item-metadata" className={cn("grid min-w-0 flex-1 gap-1", className)} {...props}>
      {children ?? (
        <>
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-medium">{entry.file.name}</span>
            {status === "done" ? (
              <CircleCheck className="size-3.5 shrink-0 text-success" aria-label="Uploaded" />
            ) : null}
            {status === "error" ? <CircleAlert className="size-3.5 shrink-0 text-destructive" aria-hidden /> : null}
          </span>
          {status === "error" ? (
            <span role="alert" className="truncate text-xs text-destructive">
              {entry.error ?? "Upload failed."}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatBytes(entry.file.size)}
              {status === "uploading" ? ` · ${Math.round(entry.progress ?? 0)}%` : null}
            </span>
          )}
          {status === "uploading" ? <FileUploadItemProgress /> : null}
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
      className={cn("h-1", className)}
      {...props}
    />
  );
}

function FileUploadItemRemove({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const entry = useFileUploadItem();
  const { removeFile } = useFileUpload();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={`Remove ${entry.file.name}`}
      onClick={() => removeFile(entry.id)}
      className={cn("shrink-0 text-muted-foreground", className)}
      {...props}
    >
      {children ?? <X aria-hidden />}
    </Button>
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
  FileUploadTrigger,
  formatBytes,
  useFileUpload,
  useFileUploadItem,
};
