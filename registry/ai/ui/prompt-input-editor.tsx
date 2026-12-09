"use client";

/**
 * Prompt input editor — the composer's text field with `@` mentions and `/` commands: typing `@`
 * (at the start of a word) or `/` (at the start of the message) opens a menu ranked by a fuzzy
 * score and grouped by `group`; ↑ ↓ move, Enter or Tab picks, Esc closes. A picked mention becomes
 * an inline chip that the caret and Backspace treat as one character. Pasted files become
 * attachments, pasted text arrives as plain text. Use it inside `<PromptInput>` in place of
 * `PromptInputTextarea`: the submitted message gets the text (each chip written as its `value`, or
 * `@label`) and `mentions`.
 * Copied from Maestro (`apps/web/src/features/session/chat/prompt-editor.tsx`, `mention-chip.tsx`,
 * `chat-next/mention-menu.tsx`), detached from its RPC, stores and i18n.
 *
 *   <PromptInputEditor mentions={files} commands={commands} onCommand={(c) => run(c.name)} />
 *
 * Props: `mentions` and `commands` (a list, or `(query) => Promise<list>`), `onCommand` (picked
 * command; without it `/name ` is written), `value` / `defaultValue` / `onValueChange` (a
 * `PromptDraft`), `placeholder`, `disabled`, `kindIcons` (chip and row icon per mention `kind`),
 * `labels`.
 */
import { Popover as PopoverPrimitive } from "radix-ui";
import type * as React from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  draftToText,
  EMPTY_DRAFT,
  findTrigger,
  OBJECT,
  offsetOf,
  type PromptCommandItem,
  type PromptDraft,
  type PromptMentionItem,
  positionOf,
  rankItems,
  readDraft,
  renderDraft,
} from "@/registry/ai/lib/prompt-mentions";
import { usePromptInputAttachments, usePromptInputEditorBinding } from "@/registry/ai/ui/prompt-input";
import {
  PromptInputMenu,
  type PromptMenuLabels,
  type PromptMenuOption,
  promptMenuOptionId,
} from "@/registry/ai/ui/prompt-input-menu";
import {
  AtSignIcon,
  BotIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  SlashIcon,
  UserIcon,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

type Source<T> = readonly T[] | ((query: string) => Promise<readonly T[]>);

export interface PromptInputEditorLabels extends PromptMenuLabels {
  mentionsHeading: string;
  commandsHeading: string;
  mentionsEmpty: string;
  commandsEmpty: string;
  menu: string;
}

const defaultLabels: PromptInputEditorLabels = {
  navigate: "Move",
  pick: "Pick",
  close: "Close",
  searching: "Searching…",
  mentionsHeading: "Mention",
  commandsHeading: "Commands",
  mentionsEmpty: "Nothing matches.",
  commandsEmpty: "No command matches.",
  menu: "Suggestions",
};

const defaultKindIcons: Record<string, React.ReactNode> = {
  default: <AtSignIcon />,
  file: <FileTextIcon />,
  image: <ImageIcon />,
  folder: <FolderIcon />,
  agent: <BotIcon />,
  user: <UserIcon />,
  command: <SlashIcon />,
};

const CHIP_CLASS =
  "mx-px inline-flex max-w-60 items-center gap-1 rounded-(--badge-radius) bg-secondary px-1.5 align-baseline font-medium text-secondary-foreground text-xs leading-5 select-none [&>svg]:size-3 [&>svg]:shrink-0 [&>span]:truncate";

// `execCommand` keeps the browser's undo stack. Some engines report failure after editing anyway,
// so success is read from the DOM: a fallback must not insert a second time.
function exec(root: HTMLElement | null, command: string, value?: string): boolean {
  if (typeof document.execCommand !== "function" || root === null) return false;
  const before = root.innerHTML;
  try {
    return document.execCommand(command, false, value) || root.innerHTML !== before;
  } catch {
    return root.innerHTML !== before;
  }
}

function sameDraft(a: PromptDraft, b: PromptDraft): boolean {
  return (
    a.text === b.text &&
    a.mentions.length === b.mentions.length &&
    a.mentions.every((mention, index) => mention.id === b.mentions[index]?.id)
  );
}

/** A static list ranked by the query, or the async source's answer (debounced). */
function useSource<T>(source: Source<T> | undefined, query: string | undefined, nameOf: (item: T) => string) {
  const [result, setResult] = useState<{ query: string; items: readonly T[] } | null>(null);
  const isStatic = Array.isArray(source);
  const nameRef = useRef(nameOf);
  nameRef.current = nameOf;
  useEffect(() => {
    if (query === undefined || source === undefined || Array.isArray(source)) return;
    let live = true;
    const timer = window.setTimeout(() => {
      (source as (q: string) => Promise<readonly T[]>)(query).then(
        (items) => {
          if (live) setResult({ query, items });
        },
        () => {
          if (live) setResult({ query, items: [] });
        },
      );
    }, 120);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [source, query]);
  if (query === undefined || source === undefined) return { items: [] as readonly T[], searching: false };
  if (isStatic) return { items: rankItems(source as readonly T[], query, nameRef.current), searching: false };
  return { items: result?.items ?? [], searching: result?.query !== query };
}

export interface PromptInputEditorProps
  extends Omit<React.ComponentProps<"div">, "children" | "onChange" | "defaultValue" | "onPaste"> {
  mentions?: Source<PromptMentionItem>;
  commands?: Source<PromptCommandItem>;
  /** A picked command; without it, `/name ` is written in the editor. */
  onCommand?: (command: PromptCommandItem) => void;
  value?: PromptDraft;
  defaultValue?: PromptDraft;
  onValueChange?: (draft: PromptDraft) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Icon per mention `kind` (and `default`), on chips and rows without their own icon. */
  kindIcons?: Record<string, React.ReactNode>;
  labels?: Partial<PromptInputEditorLabels>;
  /** Class of the floating menu. */
  menuClassName?: string;
}

function PromptInputEditor({
  mentions,
  commands,
  onCommand,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Ask anything, @ to mention, / for commands",
  disabled = false,
  kindIcons: kindIconsProp,
  labels: labelsProp,
  menuClassName,
  className,
  onKeyDown,
  onBlur,
  onFocus,
  ...props
}: PromptInputEditorProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const kindIcons = useMemo(() => ({ ...defaultKindIcons, ...kindIconsProp }), [kindIconsProp]);
  const attachments = usePromptInputAttachments();
  const bind = usePromptInputEditorBinding();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const stencil = useRef<HTMLSpanElement>(null);
  // Chips by id, kept for the editor's life: undo can bring one back.
  const registry = useRef(new Map<string, PromptMentionItem>());
  const chipCount = useRef(0);
  const lastEmitted = useRef<PromptDraft | undefined>(undefined);
  const composing = useRef(false);

  const [inner, setInner] = useState<PromptDraft>(defaultValue ?? EMPTY_DRAFT);
  const draft = value ?? inner;
  const [caret, setCaret] = useState<number | undefined>(undefined);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<string | undefined>(undefined);
  const latest = useRef({ draft, onValueChange, controlled: value !== undefined });
  latest.current = { draft, onValueChange, controlled: value !== undefined };

  const emit = useCallback((next: PromptDraft) => {
    lastEmitted.current = next;
    if (!latest.current.controlled) setInner(next);
    latest.current.onValueChange?.(next);
  }, []);

  const iconFor = useCallback(
    (kind: string | undefined) => (kind && kind in kindIcons ? kind : "default"),
    [kindIcons],
  );

  const chipElement = useCallback(
    (mention: PromptMentionItem): HTMLElement => {
      const chip = document.createElement("span");
      chip.className = CHIP_CLASS;
      chip.setAttribute("contenteditable", "false");
      chip.dataset.slot = "prompt-input-mention";
      chip.dataset.kind = mention.kind ?? "default";
      chip.title = mention.detail ? `${mention.label} · ${mention.detail}` : mention.label;
      const icon = stencil.current?.querySelector(`[data-icon="${iconFor(mention.kind)}"] > svg`);
      if (icon) {
        const copy = icon.cloneNode(true) as SVGElement;
        copy.setAttribute("aria-hidden", "true");
        chip.append(copy);
      }
      const label = document.createElement("span");
      label.textContent = mention.label;
      chip.append(label);
      chipCount.current += 1;
      const id = `m${chipCount.current}`;
      registry.current.set(id, mention);
      chip.dataset.mention = id;
      return chip;
    },
    [iconFor],
  );

  // A draft set from outside is written into the DOM; the one the editor just emitted is not.
  useLayoutEffect(() => {
    const element = root.current;
    if (element === null || draft === lastEmitted.current) return;
    lastEmitted.current = undefined;
    if (sameDraft(readDraft(element, registry.current), draft)) return;
    renderDraft(element, draft, chipElement);
  }, [draft, chipElement]);

  const caretOffset = useCallback((): number | undefined => {
    const element = root.current;
    const selection = document.getSelection();
    if (element === null || selection === null || selection.rangeCount === 0 || !selection.isCollapsed) {
      return undefined;
    }
    const node = selection.focusNode;
    if (node === null || !element.contains(node)) return undefined;
    return offsetOf(element, node, selection.focusOffset);
  }, []);

  const reportCaret = useCallback(() => setCaret(caretOffset()), [caretOffset]);

  const read = useCallback(() => {
    const element = root.current;
    if (element === null) return;
    emit(readDraft(element, registry.current));
    reportCaret();
  }, [emit, reportCaret]);

  useEffect(() => {
    const onSelectionChange = () => {
      if (!composing.current && document.activeElement === root.current) reportCaret();
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, [reportCaret]);

  const insertNodes = useCallback(
    (nodes: Node[]) => {
      const selection = document.getSelection();
      if (selection === null || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const fragment = document.createDocumentFragment();
      fragment.append(...nodes);
      const last = fragment.lastChild;
      range.insertNode(fragment);
      if (last !== null) {
        range.setStartAfter(last);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      read();
    },
    [read],
  );

  const insertText = useCallback(
    (text: string) => {
      if (text === "") {
        if (!exec(root.current, "delete")) insertNodes([]);
        return;
      }
      if (!exec(root.current, "insertText", text)) insertNodes([document.createTextNode(text)]);
    },
    [insertNodes],
  );

  const lineBreak = useCallback(() => {
    if (!exec(root.current, "insertLineBreak")) insertNodes([document.createElement("br")]);
  }, [insertNodes]);

  const insertDraft = useCallback(
    (insert: PromptDraft) => {
      if (insert.mentions.length === 0) {
        insertText(insert.text);
        return;
      }
      // Chips go in as nodes: `insertHTML` drops a trailing space and varies between engines.
      const scratch = document.createElement("div");
      renderDraft(scratch, insert, chipElement);
      insertNodes([...scratch.childNodes]);
    },
    [chipElement, insertNodes, insertText],
  );

  const select = useCallback(
    (start: number, end: number = start) => {
      const element = root.current;
      const selection = document.getSelection();
      if (element === null || selection === null) return;
      const from = positionOf(element, start);
      const to = positionOf(element, end);
      const range = document.createRange();
      range.setStart(from.node, from.offset);
      range.setEnd(to.node, to.offset);
      selection.removeAllRanges();
      selection.addRange(range);
      reportCaret();
    },
    [reportCaret],
  );

  const replace = useCallback(
    (start: number, end: number, insert: PromptDraft) => {
      root.current?.focus();
      select(start, end);
      insertDraft(insert);
      // The browser may leave the caret before inserted chips: put it after.
      select(start + insert.text.length);
      read();
    },
    [select, insertDraft, read],
  );

  // The form reads and clears the editor on submit.
  useEffect(() => {
    if (!bind) return;
    return bind({
      read: () => {
        const current = latest.current.draft;
        return { text: draftToText(current), mentions: current.mentions };
      },
      clear: () => {
        root.current?.replaceChildren();
        emit(EMPTY_DRAFT);
      },
    });
  }, [bind, emit]);

  // ── The menu ────────────────────────────────────────────────────────────────
  const rawTrigger = caret === undefined ? undefined : findTrigger(draft.text.slice(0, caret));
  const trigger =
    rawTrigger &&
    ((rawTrigger.kind === "mention" && mentions) || (rawTrigger.kind === "command" && commands)) &&
    dismissed !== `${rawTrigger.kind}:${rawTrigger.start}`
      ? rawTrigger
      : undefined;

  const mentionResult = useSource(
    mentions,
    trigger?.kind === "mention" ? trigger.query : undefined,
    (item: PromptMentionItem) => item.label,
  );
  const commandResult = useSource(
    commands,
    trigger?.kind === "command" ? trigger.query : undefined,
    (item: PromptCommandItem) => item.name,
  );

  const options: PromptMenuOption[] = useMemo(() => {
    if (trigger?.kind === "mention") {
      return mentionResult.items.map((item) => ({
        id: item.id,
        title: item.label,
        detail: item.detail,
        icon: item.icon ?? kindIcons[iconFor(item.kind)],
        section: item.group,
        disabled: item.disabled,
        mono: item.kind === "file" || item.kind === "folder",
      }));
    }
    if (trigger?.kind === "command") {
      return commandResult.items.map((item) => ({
        id: item.name,
        title: `/${item.name}`,
        detail: item.description,
        hint: item.hint,
        icon: item.icon ?? kindIcons.command,
        section: item.group,
        disabled: item.disabled,
        mono: true,
      }));
    }
    return [];
  }, [trigger?.kind, mentionResult.items, commandResult.items, kindIcons, iconFor]);

  const searching = trigger?.kind === "mention" ? mentionResult.searching : commandResult.searching;
  const open = trigger !== undefined;
  const triggerKey = trigger ? `${trigger.kind}:${trigger.start}:${trigger.query}` : "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: back to the first row when the query changes.
  useEffect(() => setActive(0), [triggerKey]);
  useEffect(() => {
    if (rawTrigger === undefined) setDismissed(undefined);
  }, [rawTrigger]);

  const pick = (index: number) => {
    if (!trigger || caret === undefined) return;
    if (trigger.kind === "mention") {
      const item = mentionResult.items[index];
      if (!item || item.disabled) return;
      replace(trigger.start, caret, { text: `${OBJECT} `, mentions: [item] });
      return;
    }
    const item = commandResult.items[index];
    if (!item || item.disabled) return;
    if (onCommand) {
      replace(0, caret, EMPTY_DRAFT);
      onCommand(item);
    } else {
      replace(0, caret, { text: `/${item.name} `, mentions: [] });
    }
  };

  // The menu sits at the trigger character.
  const anchorRef = useRef({
    getBoundingClientRect: () => root.current?.getBoundingClientRect() ?? new DOMRect(),
  });
  anchorRef.current.getBoundingClientRect = () => {
    const element = root.current;
    const fallback = element?.getBoundingClientRect() ?? new DOMRect();
    if (!element || !trigger) return fallback;
    const position = positionOf(element, trigger.start);
    const range = document.createRange();
    try {
      range.setStart(position.node, position.offset);
    } catch {
      return fallback;
    }
    range.collapse(true);
    const rect = range.getClientRects?.()[0] ?? range.getBoundingClientRect();
    return rect.height > 0 ? rect : fallback;
  };

  const chipBeforeCaret = (): HTMLElement | undefined => {
    const selection = document.getSelection();
    if (selection === null || !selection.isCollapsed || selection.focusNode === null) return undefined;
    const { focusNode, focusOffset } = selection;
    let previous: Node | null;
    if (focusNode.nodeType === Node.TEXT_NODE) {
      if (focusOffset > 0) return undefined;
      previous = focusNode.previousSibling;
    } else {
      previous = focusNode.childNodes[focusOffset - 1] ?? null;
    }
    return previous instanceof HTMLElement && previous.dataset.mention !== undefined ? previous : undefined;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (open) {
      const count = options.length;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (count > 0) setActive((i) => (i + (event.key === "ArrowDown" ? 1 : count - 1)) % count);
        return;
      }
      if ((event.key === "Enter" || event.key === "Tab") && !event.shiftKey && count > 0) {
        event.preventDefault();
        pick(active);
        return;
      }
      if (event.key === "Escape" && trigger) {
        event.preventDefault();
        setDismissed(`${trigger.kind}:${trigger.start}`);
        return;
      }
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) {
        lineBreak();
        return;
      }
      const form = root.current?.closest("form");
      const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (!form || submit?.disabled) return;
      form.requestSubmit(submit ?? undefined);
      return;
    }
    if (event.key === "Backspace" && !event.altKey && !event.metaKey) {
      if (draft.text === "" && attachments.files.length > 0) {
        event.preventDefault();
        const last = attachments.files.at(-1);
        if (last) attachments.remove(last.id);
        return;
      }
      const chip = chipBeforeCaret();
      if (chip === undefined) return;
      event.preventDefault();
      const selection = document.getSelection();
      const range = document.createRange();
      range.selectNode(chip);
      selection?.removeAllRanges();
      selection?.addRange(range);
      if (!exec(root.current, "delete")) insertNodes([]);
    }
  };

  // No rich formatting or rich drop in a text message (native `beforeinput` carries `inputType`).
  useEffect(() => {
    const element = root.current;
    if (element === null) return;
    const onBeforeInput = (event: InputEvent) => {
      if (event.inputType.startsWith("format") || event.inputType === "insertFromDrop") event.preventDefault();
      else if (event.inputType === "insertParagraph") {
        event.preventDefault();
        lineBreak();
      }
    };
    element.addEventListener("beforeinput", onBeforeInput);
    return () => element.removeEventListener("beforeinput", onBeforeInput);
  }, [lineBreak]);

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    const files = [...(event.clipboardData?.items ?? [])]
      .filter((item) => item.kind === "file")
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (files.length > 0) {
      attachments.add(files);
      return;
    }
    const text = (event.clipboardData?.getData("text/plain") ?? "").replace(/\r\n?/g, "\n").replaceAll(OBJECT, "");
    if (text !== "") insertText(text);
  };

  const heading =
    trigger?.kind === "mention" ? (
      <>
        <AtSignIcon aria-hidden />
        <span className="font-medium text-foreground">{labels.mentionsHeading}</span>
      </>
    ) : (
      <>
        <SlashIcon aria-hidden />
        <span className="font-medium text-foreground">{labels.commandsHeading}</span>
      </>
    );

  return (
    <PopoverPrimitive.Root open={open}>
      <PopoverPrimitive.Anchor virtualRef={anchorRef} />
      <div data-slot="prompt-input-editor" className={cn("relative w-full min-w-0 flex-1", className)}>
        <div
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open && options.length > 0 ? promptMenuOptionId(listId, active) : undefined}
          aria-label={placeholder}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : 0}
          {...props}
          ref={root}
          data-slot="input-group-control"
          contentEditable={!disabled}
          suppressContentEditableWarning
          spellCheck
          data-placeholder={placeholder}
          data-empty={draft.text === "" || undefined}
          className={cn(
            "field-sizing-content max-h-48 min-h-16 w-full cursor-text overflow-y-auto whitespace-pre-wrap break-words px-3 py-3 text-base outline-none md:text-sm",
            "data-empty:before:pointer-events-none data-empty:before:absolute data-empty:before:text-muted-foreground data-empty:before:content-[attr(data-placeholder)]",
            disabled && "cursor-not-allowed opacity-50",
          )}
          onInput={read}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onDrop={(event) => {
            if (!event.dataTransfer.types.includes("Files")) event.preventDefault();
          }}
          onBlur={(event) => {
            onBlur?.(event);
            setCaret(undefined);
          }}
          onFocus={(event) => {
            onFocus?.(event);
            reportCaret();
          }}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
            reportCaret();
          }}
        />
        <span ref={stencil} hidden aria-hidden>
          {Object.entries(kindIcons).map(([kind, icon]) => (
            <span key={kind} data-icon={kind}>
              {icon}
            </span>
          ))}
        </span>
      </div>
      {open ? (
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            data-slot="prompt-input-menu-content"
            side="top"
            align="start"
            sideOffset={8}
            collisionPadding={8}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onPointerDownOutside={(event) => {
              if (root.current?.contains(event.target as Node)) event.preventDefault();
            }}
            className={cn(
              "z-50 w-80 max-w-[calc(100vw-1rem)] overflow-hidden rounded-(--overlay-radius) border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay outline-hidden",
              "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:duration-fast",
              menuClassName,
            )}
          >
            <PromptInputMenu
              listId={listId}
              label={labels.menu}
              options={options}
              active={active}
              searching={searching}
              heading={heading}
              labels={labels}
              empty={trigger?.kind === "mention" ? labels.mentionsEmpty : labels.commandsEmpty}
              onPick={pick}
              onHover={setActive}
            />
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      ) : null}
    </PopoverPrimitive.Root>
  );
}

export { PromptInputEditor };
