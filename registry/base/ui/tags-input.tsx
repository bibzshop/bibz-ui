"use client";

/**
 * TagsInput — free-text tags: type and press Enter or a comma to add, Backspace
 * on an empty field first arms the last tag and a second Backspace removes it,
 * a pasted list adds them all. Duplicates, `max` and `validate` refusals animate
 * cleanly; optional suggestions appear in a popover list under the field.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`string[]`), `suggestions`
 * (`string[]`), `max`, `showCount`, `chipVariant` (`default` | `soft` | `outline` | `pill`),
 * `effect` (`ComponentEffect`), `validate(tag, tags)` (return an error message to
 * refuse), `delimiters` (default `[","]`, Enter always adds), `caseSensitive`
 * (for duplicates, default false), `addOnBlur`, `placeholder`, `label`
 * (accessible name), `messages` (`duplicate(tag)`, `max(max)`), `name`
 * (hidden input, comma-joined), `id` (goes to the input, for `<label for>`), `size` (`sm` | `default` | `lg`), `disabled`.
 *
 * Parts: TagsInput, TagsInputField (the frame), TagsInputItem, TagsInputInput,
 * TagsInputError, `useTagsInput()`. Without children: field (chips + input) and error.
 *
 *   <TagsInput label="Topics" value={topics} onValueChange={setTopics} max={5} suggestions={known} />
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import {
  type FieldSize,
  fieldList,
  fieldListEdges,
  fieldMinHeight,
  fieldOption,
  fieldPane,
  fieldSearchInput,
} from "@/registry/base/lib/field-styles";
import { Command, CommandItem, CommandList } from "@/registry/base/ui/command";
import { chipRemoveClassName, SearchFieldInput, searchFieldFrameClassName } from "@/registry/base/ui/multi-select";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { Plus, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export type TagsInputChipVariant = "default" | "soft" | "outline" | "pill";

const CHIP_VARIANT_CLASS: Record<TagsInputChipVariant, string> = {
  default:
    "rounded-[min(var(--badge-radius),max(3px,calc(var(--field-radius)-5px)))] border border-transparent bg-selected text-selected-foreground",
  soft: "rounded-[min(var(--badge-radius),max(3px,calc(var(--field-radius)-5px)))] border border-transparent bg-primary/12 text-[var(--primary-ink)]",
  outline:
    "rounded-[min(var(--badge-radius),max(3px,calc(var(--field-radius)-5px)))] border border-line-strong bg-transparent text-foreground",
  pill: "rounded-pill border border-transparent bg-selected text-selected-foreground",
};

export interface TagsInputProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?(value: string[]): void;
  suggestions?: readonly string[];
  max?: number;
  /** Show a live `count / max` badge inside the field when `max` is set. Defaults to `true` when `max` is defined. */
  showCount?: boolean;
  /** Visual style for tag chips. */
  chipVariant?: TagsInputChipVariant;
  /** Material surface modifier applied to the field and suggestion popover. */
  effect?: ComponentEffect;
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
  /** Height of the field while its tags fit on one line, on the scale shared by every control. */
  size?: FieldSize;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

interface TagsInputContextValue {
  tags: string[];
  add(raw: readonly string[]): void;
  remove(tag: string): void;
  draft: string;
  setDraft(draft: string): void;
  armedTag: string | null;
  setArmedTag(tag: string | null): void;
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
    showCount: _showCount,
    chipVariant: _chipVariant,
    effect: _effect,
    delimiters: _delimiters,
    addOnBlur: _addOnBlur,
    placeholder: _placeholder,
    label: _label,
    removeLabel: _removeLabel,
    size: _size,
    "aria-invalid": _ariaInvalid,
    "aria-describedby": _ariaDescribedby,
    ...rest
  } = props;
  const [tags, setTags] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [draft, setDraft] = React.useState("");
  const [armedTag, setArmedTag] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const anchor = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const key = (tag: string) => (caseSensitive ? tag : tag.toLowerCase());
  const full = max !== undefined && tags.length >= max;

  // Disarm if the armed tag was removed externally.
  React.useEffect(() => {
    if (armedTag !== null && !tags.includes(armedTag)) {
      setArmedTag(null);
    }
  }, [armedTag, tags]);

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
    setArmedTag(null);
    setError(problem);
    if (next.length !== tags.length) setTags(next);
  };
  const remove = (tag: string) => {
    setArmedTag(null);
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
        armedTag,
        setArmedTag,
        setDraft: (next) => {
          setDraft(next);
          setHighlight("");
          if (armedTag !== null) setArmedTag(null);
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
      <div data-slot="tags-input" className={cn("grid w-full grid-cols-[minmax(0,1fr)] gap-1.5", className)} {...rest}>
        <Command
          shouldFilter={false}
          loop
          value={highlight}
          onValueChange={setHighlight}
          // Behaviour only: the frame inside draws the surface.
          data-fx-aware={undefined}
          data-fx-surface={undefined}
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
        {name ? <input type="hidden" name={name} disabled={disabled} value={tags.join(",")} /> : null}
      </div>
    </TagsInputContext.Provider>
  );
}

/** The frame: chips, then the input; optional live counter; and the suggestion list under it. */
function TagsInputField({ className, children, ...props }: React.ComponentProps<"div">) {
  const { tags, anchor, list, props: root, inputId, matches, add, setDraft, setOpen, full } = useTagsInput();
  const m = useMotionPreset();
  const listRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      list.current = node;
      return fieldListEdges(node);
    },
    [list],
  );
  const showCount = root.showCount ?? root.max !== undefined;

  return (
    <>
      <PopoverAnchor asChild>
        <div
          ref={anchor}
          data-slot="tags-input-field"
          data-size={root.size ?? "default"}
          data-field=""
          {...effectProps(root.effect)}
          className={cn(
            searchFieldFrameClassName,
            fieldMinHeight[root.size ?? "default"],
            root.size === "sm" && "py-0.5",
            effectClass(root.effect),
            className,
          )}
          onClick={(event) => {
            if (event.target === event.currentTarget) document.getElementById(inputId)?.focus();
          }}
          {...props}
        >
          {children ?? (
            <>
              <AnimatePresence initial={false} mode="popLayout">
                {tags.map((tag) => (
                  <TagsInputItem key={tag} value={tag} />
                ))}
              </AnimatePresence>
              <TagsInputInput />
              {showCount && root.max !== undefined ? (
                <motion.span
                  layout="position"
                  transition={m.spring.snappy}
                  data-slot="tags-input-count"
                  data-full={full ? "true" : undefined}
                  aria-live="polite"
                  className={cn(
                    "ms-auto shrink-0 px-1.5 text-xs tabular-nums transition-colors duration-fast",
                    // Full is not a mistake: the count only comes forward.
                    full ? "font-medium text-foreground" : "text-muted-foreground",
                  )}
                >
                  {tags.length} / {root.max}
                </motion.span>
              ) : null}
            </>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        {...effectProps(root.effect)}
        className={cn(fieldPane, effectClass(root.effect))}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault();
        }}
      >
        <CommandList ref={listRef} data-slot="tags-input-suggestions" className={cn(fieldList, "max-h-52")}>
          {matches.map((suggestion) => (
            <CommandItem
              key={suggestion}
              value={suggestion}
              // Its own name: the list has one too, so the row lights up by itself.
              data-slot="tags-input-suggestion"
              className={cn(fieldOption, "group/suggestion")}
              onSelect={() => {
                add([suggestion]);
                setDraft("");
                setOpen(false);
              }}
            >
              <span className="truncate">{suggestion}</span>
              <Plus
                className="absolute right-2 size-4 opacity-0 group-data-[selected=true]/suggestion:opacity-100"
                aria-hidden
              />
            </CommandItem>
          ))}
        </CommandList>
      </PopoverContent>
    </>
  );
}

export interface TagsInputItemProps
  extends Omit<React.ComponentProps<"span">, "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"> {
  value: string;
  variant?: TagsInputChipVariant;
}

function TagsInputItem({ value, variant, className, children, ...props }: TagsInputItemProps) {
  const { remove, armedTag, props: root } = useTagsInput();
  const m = useMotionPreset();
  const resolvedVariant = variant ?? root.chipVariant ?? "default";
  const isArmed = armedTag === value;

  return (
    <motion.span
      layout="position"
      initial={{ opacity: 0, scale: m.scaleEnter }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: m.scaleEnter }}
      transition={m.spring.snappy}
      data-slot="tags-input-item"
      data-variant={resolvedVariant}
      data-armed={isArmed ? "true" : undefined}
      className={cn(
        "inline-flex h-6 max-w-full items-center gap-0.5 ps-2 pe-0.5 text-xs font-medium transition-[color,background-color,border-color,box-shadow]",
        CHIP_VARIANT_CLASS[resolvedVariant],
        isArmed &&
          "border-destructive bg-[color-mix(in_oklab,var(--field-fill),var(--destructive)_12%)] text-destructive",
        className,
      )}
      {...props}
    >
      <span className="truncate">{children ?? value}</span>
      <button
        type="button"
        aria-label={root.removeLabel?.(value) ?? `Remove ${value}`}
        disabled={root.disabled}
        onClick={() => remove(value)}
        className={cn(chipRemoveClassName, isArmed && "hover:bg-destructive/20")}
      >
        <X className="size-3" aria-hidden />
      </button>
    </motion.span>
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
    armedTag,
    setArmedTag,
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
      onClick={() => setOpen(true)}
      onBlur={() => {
        setArmedTag(null);
        if (addOnBlur && draft.trim() !== "") commit();
      }}
      onKeyDown={(event) => {
        // With a suggestion highlighted, Enter picks it (cmdk); otherwise it adds the typed text.
        if (event.key === "Enter" && !(open && highlight !== "")) {
          event.preventDefault();
          commit();
        } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
          event.preventDefault();
          const lastTag = tags[tags.length - 1]!;
          if (armedTag === lastTag) {
            remove(lastTag);
          } else {
            setArmedTag(lastTag);
          }
        } else if (event.key === "Escape") {
          setArmedTag(null);
          setOpen(false);
        } else if (event.key === "ArrowDown" && !open) {
          setOpen(true);
        } else if (armedTag !== null && event.key.length === 1) {
          setArmedTag(null);
        }
      }}
      className={cn(fieldSearchInput, "min-w-28", className)}
      {...props}
    />
  );
}

/** The last refusal (duplicate, max, invalid), announced politely with smooth reveal. */
function TagsInputError({
  className,
  ...props
}: Omit<React.ComponentProps<"p">, "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd">) {
  const { error, errorId } = useTagsInput();
  const m = useMotionPreset();
  return (
    <div aria-live="polite" className="min-h-0">
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p
            key={error}
            id={errorId}
            data-slot="tags-input-error"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={m.transition.fast}
            className={cn("overflow-hidden text-[0.8125rem] leading-5 text-destructive", className)}
            {...props}
          >
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export { TagsInput, TagsInputError, TagsInputField, TagsInputInput, TagsInputItem, useTagsInput };
