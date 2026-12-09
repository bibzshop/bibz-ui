/**
 * File icons by type, and the git status mark. Copied from Maestro
 * (`apps/web/src/features/files/file-icons.tsx`): its hue tokens became Bibz roles and chart
 * colours, its icons come from the icon module. Classes are written whole (Tailwind's scanner).
 *
 * `fileLook({ kind, name }, open)` → { icon, tone }; `FileTypeIcon`; `GitStatusMark` (`status`).
 */
import type * as React from "react";

import {
  BracesIcon,
  CodeIcon,
  FileCodeIcon,
  FileIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
  ImageIcon,
  LinkIcon,
  LockIcon,
  PaintbrushIcon,
  SquareTerminalIcon,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

type Icon = React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

export type FileKind = "file" | "dir" | "symlink";

export interface FileLook {
  icon: Icon;
  tone: string;
}

const code = (tone: string): FileLook => ({ icon: FileCodeIcon, tone });
const data: FileLook = { icon: BracesIcon, tone: "text-warning-ink" };
const image: FileLook = { icon: ImageIcon, tone: "text-chart-1" };
const style: FileLook = { icon: PaintbrushIcon, tone: "text-chart-3" };
const shell: FileLook = { icon: SquareTerminalIcon, tone: "text-success" };
const doc: FileLook = { icon: FileTextIcon, tone: "text-muted-foreground" };

const BY_EXT: Record<string, FileLook> = {
  ts: code("text-info"),
  tsx: code("text-info"),
  mts: code("text-info"),
  cts: code("text-info"),
  js: code("text-warning-ink"),
  jsx: code("text-warning-ink"),
  mjs: code("text-warning-ink"),
  cjs: code("text-warning-ink"),
  vue: code("text-success"),
  svelte: code("text-chart-1"),
  swift: code("text-chart-1"),
  py: code("text-info"),
  rs: code("text-chart-1"),
  go: code("text-chart-2"),
  php: code("text-chart-3"),
  rb: code("text-destructive"),
  java: code("text-chart-1"),
  kt: code("text-chart-3"),
  c: code("text-chart-3"),
  h: code("text-chart-3"),
  cpp: code("text-chart-3"),
  sql: { icon: BracesIcon, tone: "text-chart-2" },
  md: doc,
  mdx: doc,
  markdown: doc,
  txt: { icon: FileTextIcon, tone: "text-subtle-foreground" },
  json: data,
  jsonc: data,
  yml: data,
  yaml: data,
  toml: data,
  xml: data,
  ini: data,
  env: data,
  sh: shell,
  zsh: shell,
  bash: shell,
  css: style,
  scss: style,
  less: style,
  html: { icon: CodeIcon, tone: "text-chart-1" },
  png: image,
  jpg: image,
  jpeg: image,
  gif: image,
  webp: image,
  svg: image,
  ico: image,
  lock: { icon: LockIcon, tone: "text-subtle-foreground" },
};

const DEFAULT: FileLook = { icon: FileIcon, tone: "text-subtle-foreground" };

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot <= 0 ? (name.startsWith(".env") ? "env" : "") : name.slice(dot + 1).toLowerCase();
}

/** The icon and tone of a tree entry. */
export function fileLook(entry: { kind?: FileKind; name: string }, open = false): FileLook {
  if (entry.kind === "dir") return { icon: open ? FolderOpenIcon : FolderIcon, tone: "text-info" };
  if (entry.kind === "symlink") return { icon: LinkIcon, tone: "text-chart-2" };
  return BY_EXT[extensionOf(entry.name)] ?? DEFAULT;
}

/** A file's icon in its tone. */
export function FileTypeIcon({
  name,
  kind = "file",
  open = false,
  className,
}: {
  name: string;
  kind?: FileKind;
  open?: boolean;
  className?: string;
}) {
  const look = fileLook({ kind, name }, open);
  const Glyph = look.icon;
  return <Glyph aria-hidden className={cn("size-4 shrink-0", look.tone, className)} />;
}

/** M modified, A added, D deleted, R renamed, U conflicted, ? untracked. */
export type GitStatus = "M" | "A" | "D" | "R" | "C" | "U" | "?";

const GIT_MARK: Record<string, string> = {
  A: "bg-success/15 text-success",
  "?": "bg-success/15 text-success",
  D: "bg-destructive/15 text-destructive",
  U: "bg-destructive/15 text-destructive",
  R: "bg-info/15 text-info",
  C: "bg-info/15 text-info",
};

export const GIT_STATUS_LABELS: Record<GitStatus, string> = {
  M: "Modified",
  A: "Added",
  D: "Deleted",
  R: "Renamed",
  C: "Copied",
  U: "Conflicted",
  "?": "Untracked",
};

/** The git status as a small square letter. */
export function GitStatusMark({
  status,
  label,
  className,
  ...props
}: React.ComponentProps<"span"> & { status: GitStatus; label?: string }) {
  return (
    <span
      data-slot="git-status-mark"
      data-status={status}
      title={label ?? GIT_STATUS_LABELS[status]}
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-[3px] font-medium font-mono text-[10px]",
        GIT_MARK[status] ?? "bg-warning/15 text-warning-ink",
        className,
      )}
      {...props}
    >
      {status === "?" ? "U" : status}
    </span>
  );
}
