"use client";

/**
 * PathField — a file-system path typed by hand, with a "Browse…" button when
 * the caller can open a folder picker. The value is written on Enter or blur;
 * Escape cancels the typing. PathListField — a list of paths: each row can be
 * removed, a field at the bottom adds one.
 *
 * Props: `label` (required accessible name), `value`, `onValueChange`,
 * `onBrowse` (async, resolves to a path or `undefined` when cancelled),
 * `placeholder`, `browseLabel`, `size`, `aria-invalid`, `aria-describedby`; PathListField adds `emptyLabel`, `addLabel`,
 * `addFieldLabel` and `removeLabel(path)`.
 */
import * as React from "react";

import type { FieldStateProps } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Input } from "@/registry/base/ui/input";
import { Folder, FolderOpen, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

/** Opens the system folder picker; `undefined` when cancelled. */
export type BrowsePath = () => Promise<string | undefined>;

export interface PathFieldProps extends FieldStateProps {
  label: string;
  value: string;
  onValueChange(value: string): void;
  onBrowse?: BrowsePath;
  placeholder?: string;
  browseLabel?: string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  id?: string;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
}

function PathField({
  label,
  value,
  onValueChange,
  onBrowse,
  placeholder,
  browseLabel = "Browse…",
  disabled = false,
  effect,
  size = "default",
  id,
  className,
  ref,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: PathFieldProps) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next !== value) onValueChange(next);
  };
  const browse = async () => {
    const picked = await onBrowse?.();
    if (picked !== undefined && picked !== value) {
      setDraft(null);
      onValueChange(picked);
    }
  };
  return (
    <div data-slot="path-field" className={cn("flex w-full items-center gap-1.5", className)}>
      <Input
        ref={ref}
        size={size}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        id={id}
        aria-label={label}
        value={draft ?? value}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          } else if (event.key === "Escape" && draft !== null) {
            event.stopPropagation();
            setDraft(null);
          }
        }}
        effect={effect}
        className="font-mono"
      />
      {onBrowse ? (
        <Button
          type="button"
          size={size}
          variant="secondary"
          effect={effect}
          disabled={disabled}
          onClick={() => void browse()}
        >
          <FolderOpen />
          {browseLabel}
        </Button>
      ) : null}
    </div>
  );
}

export interface PathListFieldProps {
  label: string;
  value: readonly string[];
  onValueChange(value: string[]): void;
  onBrowse?: BrowsePath;
  placeholder?: string;
  browseLabel?: string;
  emptyLabel?: string;
  addLabel?: string;
  addFieldLabel?: string;
  removeLabel?: (path: string) => string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

function PathListField({
  label,
  value,
  onValueChange,
  onBrowse,
  placeholder,
  browseLabel = "Browse…",
  emptyLabel = "No paths yet.",
  addLabel = "Add",
  addFieldLabel = "Path to add",
  removeLabel = (path) => `Remove ${path}`,
  disabled = false,
  effect,
  className,
}: PathListFieldProps) {
  const [draft, setDraft] = React.useState("");

  const add = (path: string) => {
    const next = path.trim();
    if (next === "" || value.includes(next)) return;
    onValueChange([...value, next]);
  };
  const submit = () => {
    add(draft);
    setDraft("");
  };
  const browse = async () => {
    const picked = await onBrowse?.();
    if (picked !== undefined) add(picked);
  };

  return (
    <fieldset
      aria-label={label}
      data-slot="path-list-field"
      className={cn("m-0 flex w-full min-w-0 flex-col gap-1.5 border-0 p-0", className)}
    >
      {value.length === 0 ? (
        <p className="m-0 rounded-(--field-radius) border border-dashed border-line px-3 py-2 text-sm text-muted-foreground">
          {emptyLabel}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-line overflow-hidden rounded-[min(var(--field-radius),var(--card-radius),1rem)] border border-line p-0">
          {value.map((path) => (
            <li
              key={path}
              className="group/path flex min-h-9 items-center gap-2 ps-3 pe-1.5 transition-colors duration-fast hover:bg-accent/50"
            >
              <Folder aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate py-1 font-mono text-sm" title={path}>
                {path}
              </span>
              <IconButton
                label={removeLabel(path)}
                size="xs"
                className="text-muted-foreground hover:text-foreground"
                disabled={disabled}
                onClick={() => onValueChange(value.filter((candidate) => candidate !== path))}
              >
                <X />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-1.5">
        <Input
          aria-label={addFieldLabel}
          value={draft}
          placeholder={placeholder}
          disabled={disabled}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          effect={effect}
          className="font-mono"
        />
        <Button
          type="button"
          variant="secondary"
          effect={effect}
          disabled={disabled || draft.trim() === ""}
          onClick={submit}
        >
          {addLabel}
        </Button>
        {onBrowse ? (
          <Button type="button" variant="secondary" effect={effect} disabled={disabled} onClick={() => void browse()}>
            <FolderOpen />
            {browseLabel}
          </Button>
        ) : null}
      </div>
    </fieldset>
  );
}

export { PathField, PathListField };
