"use client";

/**
 * Diff file list — the changed files of a diff, one row each: the status letter in its tone, the
 * name in bold, the folder muted, the former name of a rename, and the +/− counts. A listbox:
 * ↑ ↓ Home End move and pick. Copied from Maestro (`apps/web/src/features/git/file-row.tsx`),
 * detached from its git actions (stage, discard), contract and i18n; row actions come as children
 * of `renderActions`.
 *
 * Props: `files` (`DiffFile[]`), `value` / `defaultValue` / `onValueChange` (the picked path),
 * `renderActions(file)`, `label`.
 */
import type * as React from "react";
import { useRef, useState } from "react";

import { countLines, type DiffFile, splitPath } from "@/registry/ai/ui/diff-viewer/diff-model";
import { DiffStat, DiffStatusBadge } from "@/registry/ai/ui/diff-viewer/diff-viewer";
import { cn } from "@/registry/core/lib/utils";

export interface DiffFileListProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  files: readonly DiffFile[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (path: string) => void;
  /** Buttons shown at the right of a row on hover or focus. */
  renderActions?: (file: DiffFile) => React.ReactNode;
  label?: string;
}

function DiffFileList({
  files,
  value,
  defaultValue,
  onValueChange,
  renderActions,
  label = "Changed files",
  className,
  ...props
}: DiffFileListProps) {
  const [inner, setInner] = useState(defaultValue);
  const selected = value ?? inner;
  const listRef = useRef<HTMLDivElement>(null);
  const pick = (path: string) => {
    if (value === undefined) setInner(path);
    onValueChange?.(path);
  };
  const focusRow = (index: number) => {
    const row = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]')[index];
    row?.focus();
    const file = files[index];
    if (file) pick(file.path);
  };
  const current = Math.max(
    0,
    files.findIndex((f) => f.path === selected),
  );

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={label}
      data-slot="diff-file-list"
      className={cn("flex min-w-0 flex-col gap-px", className)}
      onKeyDown={(event) => {
        const index = files.findIndex((f) => f.path === (event.target as HTMLElement).dataset.path);
        const to =
          event.key === "ArrowDown"
            ? index + 1
            : event.key === "ArrowUp"
              ? index - 1
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? files.length - 1
                  : undefined;
        if (to === undefined || to < 0 || to >= files.length) return;
        event.preventDefault();
        focusRow(to);
      }}
      {...props}
    >
      {files.map((file, index) => {
        const { name, dir } = splitPath(file.path);
        const { added, deleted } = countLines(file.hunks);
        const isSelected = file.path === selected;
        return (
          <div
            key={file.path}
            role="option"
            aria-selected={isSelected}
            tabIndex={index === current ? 0 : -1}
            data-slot="diff-file-list-item"
            data-path={file.path}
            data-selected={isSelected || undefined}
            onClick={() => pick(file.path)}
            className={cn(
              "group flex min-w-0 cursor-default items-center gap-2.5 rounded-(--nav-radius) py-1 pr-2 pl-2 outline-none pointer-coarse:min-h-11",
              "hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
              "data-selected:bg-selected data-selected:text-selected-foreground",
              // A style may choose with a strong fill: everything on it then takes the fill's own ink.
              "data-selected:[&_span]:text-inherit data-selected:[&_[data-slot=diff-status-badge]]:bg-[color-mix(in_oklab,currentColor_12%,transparent)]",
            )}
          >
            <DiffStatusBadge status={file.status} />
            <span className="flex min-w-0 flex-1 items-baseline gap-2" title={file.path}>
              <span
                className={cn(
                  "min-w-0 truncate font-medium text-sm",
                  file.status === "D" && "text-muted-foreground line-through",
                )}
              >
                {name}
              </span>
              {dir ? <span className="min-w-0 shrink-[99] truncate text-muted-foreground text-xs">{dir}</span> : null}
              {file.oldPath ? (
                <span className="min-w-0 truncate text-info text-xs">← {splitPath(file.oldPath).name}</span>
              ) : null}
            </span>
            {file.binary ? null : (
              <DiffStat
                added={added}
                deleted={deleted}
                className={cn(renderActions && "group-focus-within:hidden group-hover:hidden pointer-coarse:hidden")}
              />
            )}
            {renderActions ? (
              <span className="hidden items-center gap-0.5 group-focus-within:flex group-hover:flex pointer-coarse:flex">
                {renderActions(file)}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export { DiffFileList };
