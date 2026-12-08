"use client";

/**
 * TagsInput — free-text tags: type and press Enter or a comma to add, Backspace
 * on an empty field removes the last, a pasted list adds them all. Duplicates
 * are refused; `max` and `validate` too, with a message. Optional suggestions
 * in a list under the field (the same field and chips as `multi-select`).
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`string[]`), `suggestions`
 * (`string[]`), `max`, `validate(tag, tags)` (return an error message to
 * refuse), `delimiters` (default `[","]`, Enter always adds), `caseSensitive`
 * (for duplicates, default false), `addOnBlur`, `placeholder`, `label`
 * (accessible name), `messages` (`duplicate(tag)`, `max(max)`), `name`
 * (hidden input, comma-joined), `id` (goes to the input, for `<label for>`), `disabled`.
 *
 * Parts: TagsInput, TagsInputField (the frame), TagsInputItem, TagsInputInput,
 * TagsInputError, `useTagsInput()`. Without children: field (chips + input) and error.
 *
 *   <TagsInput label="Topics" value={topics} onValueChange={setTopics} max={5} suggestions={known} />
 */
import * as React from "react";

import { Command, CommandItem, CommandList } from "@/registry/base/ui/command";
import { MultiSelectChip, SearchFieldInput, searchFieldFrameClassName } from "@/registry/base/ui/multi-select";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { cn } from "@/registry/core/lib/utils";

export interface TagsInputProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?(value: string[]): void;
  suggestions?: readonly string[];
  max?: number;
  validate?(tag: string, tags: readonly string[]): string | undefined | null;
  delimiters?: readonly string[];
  caseSensitive?: boolean;
  addOnBlur?: boolean;
  placeholder?: string;
  label?: string;
  messages?: { duplicate?(tag: string): string; max?(max: number): string };
  removeLabel?(tag: string): string;
  name?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

interface TagsInputContextValue {
  tags: string[];
  add(raw: readonly string[]): void;
  remove(tag: string): void;
  draft: string;
  setDraft(draft: string): void;
  error: string | null;
  errorId: string;
  inputId: string;
  full: boolean;
  matches: string[];
  open: boolean;
  setOpen(open: boolean): void;
  props: TagsInputProps;
  anchor: React.RefObject<HTMLDivElement | null>;
  list: React.RefObject<HTMLDivElement | null>;
  highlight: string;
}

const TagsInputContext = React.createContext<TagsInputContextValue | null>(null);

function useTagsInput() {
  const context = React.useContext(TagsInputContext);
  if (!context) throw new Error("TagsInput parts must be inside <TagsInput>.");
  return context;
}

function TagsInput(props: TagsInputProps) {
  const {
    value: valueProp,
    defaultValue = [],
    onValueChange,
    suggestions = [],
    max,
    validate,
    caseSensitive = false,
    messages,
    name,
    disabled,
    id: inputIdProp,
    className,
    children,
    // Consumed by the parts.
    delimiters: _delimiters,
    addOnBlur: _addOnBlur,
    placeholder: _placeholder,
    label: _label,
    removeLabel: _removeLabel,
    "aria-invalid": _ariaInvalid,
    "aria-describedby": _ariaDescribedby,
    ...rest
  } = props;
  const [tags, setTags] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [draft, setDraft] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const anchor = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const key = (tag: string) => (caseSensitive ? tag : tag.toLowerCase());
  const full = max !== undefined && tags.length >= max;

  const add = (raw: readonly string[]) => {
    const next = [...tags];
    let problem: string | null = null;
    for (const piece of raw) {
      const tag = piece.trim();
      if (tag === "") continue;
      if (next.some((t) => key(t) === key(tag))) {
        problem = messages?.duplicate?.(tag) ?? `"${tag}" is already there.`;
        continue;
      }
      if (max !== undefined && next.length >= max) {
        problem = messages?.max?.(max) ?? `${max} at most.`;
        break;
      }
      const invalid = validate?.(tag, next);
      if (invalid) {
        problem = invalid;
        continue;
      }
      next.push(tag);
    }
    setError(problem);
    if (next.length !== tags.length) setTags(next);
  };
  const remove = (tag: string) => {
    setError(null);
    setTags(tags.filter((t) => t !== tag));
  };

  const typed = draft.trim().toLowerCase();
  const taken = new Set(tags.map(key));
  const matches = suggestions.filter((s) => !taken.has(key(s)) && (typed === "" || s.toLowerCase().includes(typed)));
  // No suggestion is highlighted until the arrows move into the list: Enter adds what was typed.
  const [highlight, setHighlight] = React.useState("");

  return (
    <TagsInputContext.Provider
      value={{
        tags,
        add,
        remove,
        draft,
        highlight,
        setDraft: (next) => {
          setDraft(next);
          setHighlight("");
          if (error) setError(null);
        },
        error,
        errorId: `${id}-error`,
        inputId: inputIdProp ?? `${id}-input`,
        full,
        matches,
        open: open && !disabled && !full && matches.length > 0,
        setOpen,
        props,
        anchor,
        list,
      }}
    >
      <div data-slot="tags-input" className={cn("grid w-full gap-1.5", className)} {...rest}>
        <Command
          shouldFilter={false}
          loop
          value={highlight}
          onValueChange={setHighlight}
          className="h-auto overflow-visible bg-transparent"
        >
          <Popover open={open && !disabled && !full && matches.length > 0} onOpenChange={setOpen}>
            {children ?? (
              <>
                <TagsInputField />
                <TagsInputError />
              </>
            )}
          </Popover>
        </Command>
        {name ? <input type="hidden" name={name} value={tags.join(",")} /> : null}
      </div>
    </TagsInputContext.Provider>
  );
}

/** The frame: chips, then the input; and the suggestion list under it. */
function TagsInputField({ className, children, ...props }: React.ComponentProps<"div">) {
  const { tags, anchor, list, props: root, inputId, matches, add, setDraft, setOpen } = useTagsInput();
  return (
    <>
      <PopoverAnchor asChild>
        <div
          ref={anchor}
          data-slot="tags-input-field"
          className={cn(searchFieldFrameClassName, root.disabled && "pointer-events-none opacity-50", className)}
          onClick={(event) => {
            if (event.target === event.currentTarget) document.getElementById(inputId)?.focus();
          }}
          {...props}
        >
          {children ?? (
            <>
              {tags.map((tag) => (
                <TagsInputItem key={tag} value={tag} />
              ))}
              <TagsInputInput />
            </>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-1"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault();
        }}
      >
        <CommandList ref={list} data-slot="tags-input-suggestions">
          {matches.map((suggestion) => (
            <CommandItem
              key={suggestion}
              value={suggestion}
              onSelect={() => {
                add([suggestion]);
                setDraft("");
                setOpen(false);
              }}
            >
              {suggestion}
            </CommandItem>
          ))}
        </CommandList>
      </PopoverContent>
    </>
  );
}

function TagsInputItem({
  value,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof MultiSelectChip>, "removeLabel" | "onRemove"> & { value: string }) {
  const { remove, props: root } = useTagsInput();
  return (
    <MultiSelectChip
      data-slot="tags-input-item"
      removeLabel={root.removeLabel?.(value) ?? `Remove ${value}`}
      disabled={root.disabled}
      onRemove={() => remove(value)}
      className={className}
      {...props}
    >
      {children ?? value}
    </MultiSelectChip>
  );
}

function TagsInputInput({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SearchFieldInput>, "open" | "listRef" | "onValueChange">) {
  const {
    list,
    highlight,
    tags,
    add,
    remove,
    draft,
    setDraft,
    full,
    error,
    errorId,
    inputId,
    open,
    setOpen,
    props: root,
  } = useTagsInput();
  const { delimiters = [","], addOnBlur = false, placeholder = "Add a tag…", label, disabled } = root;
  const splitter = new RegExp(`[${["\n", "\t", ...delimiters].map((d) => d.replace(/[\\\]^-]/g, "\\$&")).join("")}]`);
  const commit = () => {
    add([draft]);
    setDraft("");
  };
  return (
    <SearchFieldInput
      id={inputId}
      open={open}
      listRef={list}
      data-slot="tags-input-input"
      aria-label={label}
      aria-invalid={error ? true : root["aria-invalid"]}
      aria-describedby={[error && errorId, root["aria-describedby"]].filter(Boolean).join(" ") || undefined}
      placeholder={full ? undefined : placeholder}
      disabled={disabled}
      value={draft}
      onValueChange={(next) => {
        if (delimiters.some((d) => next.includes(d))) {
          const pieces = next.split(splitter);
          const rest = pieces.pop() ?? "";
          add(pieces);
          setDraft(rest);
        } else {
          setDraft(next);
        }
        setOpen(true);
      }}
      onPaste={(event) => {
        const text = event.clipboardData.getData("text");
        if (!splitter.test(text)) return;
        event.preventDefault();
        add(text.split(splitter));
      }}
      onFocus={() => setOpen(true)}
      onBlur={() => {
        if (addOnBlur && draft.trim() !== "") commit();
      }}
      onKeyDown={(event) => {
        // With a suggestion highlighted, Enter picks it (cmdk); otherwise it adds the typed text.
        if (event.key === "Enter" && !(open && highlight !== "")) {
          event.preventDefault();
          commit();
        } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
          remove(tags[tags.length - 1]!);
        } else if (event.key === "Escape") {
          setOpen(false);
        }
      }}
      className={cn(
        "h-7 min-w-24 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

/** The last refusal (duplicate, max, invalid), announced politely. */
function TagsInputError({ className, ...props }: React.ComponentProps<"p">) {
  const { error, errorId } = useTagsInput();
  return (
    <p
      id={errorId}
      data-slot="tags-input-error"
      aria-live="polite"
      className={cn("min-h-0 text-sm text-destructive empty:hidden", className)}
      {...props}
    >
      {error}
    </p>
  );
}

export { TagsInput, TagsInputField, TagsInputItem, TagsInputInput, TagsInputError, useTagsInput };
