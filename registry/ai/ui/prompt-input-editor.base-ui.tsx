"use client";

/**
 * Prompt input editor — the composer's text field with trigger menus: `@` mentions, `/` commands,
 * and any trigger you declare (`#` issues, `:` emoji, `!` actions…). Typing a trigger character
 * (at the start of a word, or of the message for `position: "start"`) opens a menu ranked by a
 * fuzzy score and grouped by `group`; ↑ ↓ move, Enter or Tab picks, Esc closes. A picked item
 * becomes an inline chip tinted by its tone (the caret and Backspace treat it as one character),
 * plain text, or an action. Pasted files become attachments, pasted text arrives as plain text.
 * Use it inside `<PromptInput>` in place of `PromptInputTextarea`: the submitted message gets the
 * text (each chip written as its `value`) and `mentions`.
 * Copied from Maestro (`apps/web/src/features/session/chat/prompt-editor.tsx`, `mention-chip.tsx`,
 * `chat-next/mention-menu.tsx`), detached from its RPC, stores and i18n.
 *
 *   <PromptInputEditor
 *     mentions={files}
 *     commands={commands}
 *     triggers={[{ char: "#", title: "Issues", tone: "warning", items: searchIssues }]}
 *   />
 *
 * A trigger (`PromptInputTrigger`): `char`, `title`, `icon`, `tone`, `items` (a list, or
 * `(query) => Promise<list>`), `insert` (`"chip"` default, `"text"`, `"none"`, or
 * `(item) => string`), `onSelect(item, query)`, `renderItem`, `empty`, `position`, `allowSpaces`,
 * `pattern`, `limit`, `showChar`, `mono`. `mentions` and `commands` are the `@` and `/` triggers
 * written short; a trigger with the same `char` in `triggers` replaces them.
 * Other props: `onCommand` (picked command; without it `/name ` is written), `value` /
 * `defaultValue` / `onValueChange` (a `PromptDraft`), `placeholder`, `disabled`, `kindIcons`
 * (chip and row icon per mention `kind`), `labels`, `effect`.
 *
 * Base UI twin of `prompt-input-editor.tsx` (docs/primitives.md): only the menu's popover changes
 * (Base UI's Popover, anchored to the same virtual element at the trigger character).
 */
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import type * as React from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  draftToText,
  EMPTY_DRAFT,
  findTriggerMatch,
  KIND_TONES,
  OBJECT,
  offsetOf,
  type PromptCommandItem,
  type PromptDraft,
  type PromptMentionItem,
  type PromptTone,
  type PromptTriggerItem,
  positionOf,
  rankTriggerItems,
  readDraft,
  renderDraft,
  toneColor,
} from "@/registry/ai/lib/prompt-mentions";
import {
  usePromptInputAttachments,
  usePromptInputEditorBinding,
  usePromptInputState,
} from "@/registry/ai/ui/prompt-input";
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
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, useActiveEffect } from "@/registry/core/lib/utils";

type Source<T> = readonly T[] | ((query: string) => Promise<readonly T[]>);

/** A menu opened by a character. */
export interface PromptInputTrigger {
  /** One character: `@`, `/`, `#`, `!`, `:`… */
  char: string;
  /** The menu heading. */
  title?: string;
  /** The heading icon, and the row icon of items without one. */
  icon?: React.ReactNode;
  /** The heading's, the active row's and (after the item's and its kind's) the chips' colour. */
  tone?: PromptTone;
  /** `word` (default): at the start of any word. `start`: only at the start of the message. */
  position?: "word" | "start";
  /** The query may hold single spaces (`@Ada Lovelace`). Default false. */
  allowSpaces?: boolean;
  /** The query must match this for the trigger to count. */
  pattern?: RegExp;
  /** A list ranked by the fuzzy score, or an async search (debounced, the last answer wins). */
  items: Source<PromptTriggerItem>;
  /** What a pick writes: a chip (default), its text (`value` or `<char><label>`), nothing, or your text. */
  insert?: "chip" | "text" | "none" | ((item: PromptTriggerItem) => string);
  /** Called after the pick is written: run an action, open a dialog… */
  onSelect?: (item: PromptTriggerItem, query: string) => void;
  /** Replaces a row's content. */
  renderItem?: (item: PromptTriggerItem, state: { active: boolean; query: string }) => React.ReactNode;
  /** Shown when nothing matches. */
  empty?: React.ReactNode;
  /** Prefix row titles with the character (`/compact`). */
  showChar?: boolean;
  /** Row titles in the code face. */
  mono?: boolean;
  /** At most this many rows (50). */
  limit?: number;
}

export interface PromptInputEditorLabels extends PromptMenuLabels {
  mentionsHeading: string;
  commandsHeading: string;
  mentionsEmpty: string;
  commandsEmpty: string;
  empty: string;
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
  empty: "Nothing matches.",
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

const COMMAND_PATTERN = /^[\p{L}\p{N}:_-]*$/u;

// A tinted chip: the tone mixed into the surface, its icon in the tone itself.
const CHIP_CLASS =
  "mx-px inline-flex max-w-60 items-center gap-1 rounded-(--badge-radius) bg-[color-mix(in_oklab,var(--tone)_13%,transparent)] px-1.5 align-baseline font-medium text-[color-mix(in_oklab,var(--tone)_62%,var(--foreground))] text-[0.8125rem] leading-5 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tone)_20%,transparent)] select-none [&>svg]:size-3 [&>svg]:shrink-0 [&>svg]:text-(--tone) [&>span]:truncate";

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

/** The active trigger's rows: a static list ranked by the query, or the async source's answer. */
function useTriggerItems(trigger: PromptInputTrigger | undefined, query: string | undefined) {
  const [result, setResult] = useState<{ key: string; char: string; items: readonly PromptTriggerItem[] } | null>(null);
  const source = trigger?.items;
  const char = trigger?.char ?? "";
  const key = trigger && query !== undefined ? `${char}\u0000${query}` : "";
  useEffect(() => {
    if (key === "" || source === undefined || Array.isArray(source)) return;
    const search = source as (q: string) => Promise<readonly PromptTriggerItem[]>;
    const q = key.slice(key.indexOf("\u0000") + 1);
    let live = true;
    const timer = window.setTimeout(() => {
      search(q).then(
        (items) => {
          if (live) setResult({ key, char, items });
        },
        () => {
          if (live) setResult({ key, char, items: [] });
        },
      );
    }, 120);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [source, key, char]);
  if (trigger === undefined || query === undefined || source === undefined) {
    return { items: [] as readonly PromptTriggerItem[], searching: false };
  }
  if (Array.isArray(source)) {
    return { items: rankTriggerItems(source as readonly PromptTriggerItem[], query, trigger.limit), searching: false };
  }
  // While the next answer comes, the last one for the same trigger stays: no flicker per key.
  const items = result?.char === char ? result.items : [];
  return { items: items.slice(0, trigger.limit ?? 50), searching: result?.key !== key };
}

function commandItem(command: PromptCommandItem): PromptTriggerItem {
  return {
    id: command.name,
    label: command.name,
    detail: command.description,
    group: command.group,
    icon: command.icon,
    hint: command.hint,
    disabled: command.disabled,
    kind: "command",
    value: `/${command.name}`,
    data: command,
  };
}

export interface PromptInputEditorProps
  extends Omit<React.ComponentProps<"div">, "children" | "onChange" | "defaultValue" | "onPaste"> {
  /** The `@` trigger's items. */
  mentions?: Source<PromptMentionItem>;
  /** The `/` trigger's items (at the start of the message only). */
  commands?: Source<PromptCommandItem>;
  /** A picked command; without it, `/name ` is written in the editor. */
  onCommand?: (command: PromptCommandItem) => void;
  /** More menus, or `@` and `/` your way. */
  triggers?: readonly PromptInputTrigger[];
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
  /** The menu's material; defaults to the composer's. */
  effect?: EffectProp;
}

function PromptInputEditor({
  mentions,
  commands,
  onCommand,
  triggers: triggersProp,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Ask anything, @ to mention, / for commands",
  disabled = false,
  kindIcons: kindIconsProp,
  labels: labelsProp,
  menuClassName,
  effect,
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
  const composer = usePromptInputState();
  const fx = useActiveEffect(effect ?? composer?.effect);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const stencil = useRef<HTMLSpanElement>(null);
  // Chips by id, kept for the editor's life: undo can bring one back.
  const registry = useRef(new Map<string, PromptMentionItem>());
  const chipCount = useRef(0);
  const lastEmitted = useRef<PromptDraft | undefined>(undefined);
  const composing = useRef(false);
  /** What the last send took away, in case it fails. */
  const sent = useRef<PromptDraft | undefined>(undefined);

  const [inner, setInner] = useState<PromptDraft>(defaultValue ?? EMPTY_DRAFT);
  const draft = value ?? inner;
  const [caret, setCaret] = useState<number | undefined>(undefined);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<string | undefined>(undefined);
  const latest = useRef({ draft, onValueChange, controlled: value !== undefined });
  latest.current = { draft, onValueChange, controlled: value !== undefined };

  // `@` and `/` written short, unless `triggers` declares its own.
  const commandSource = useMemo<Source<PromptTriggerItem> | undefined>(() => {
    if (commands === undefined) return undefined;
    if (Array.isArray(commands)) return (commands as readonly PromptCommandItem[]).map(commandItem);
    const search = commands as (q: string) => Promise<readonly PromptCommandItem[]>;
    return (query: string) => search(query).then((list) => list.map(commandItem));
  }, [commands]);

  const triggers = useMemo<PromptInputTrigger[]>(() => {
    const list = [...(triggersProp ?? [])];
    const has = (char: string) => list.some((t) => t.char === char);
    if (mentions !== undefined && !has("@")) {
      list.push({
        char: "@",
        title: labels.mentionsHeading,
        icon: <AtSignIcon />,
        tone: "info",
        allowSpaces: true,
        items: mentions,
        empty: labels.mentionsEmpty,
      });
    }
    if (commandSource !== undefined && !has("/")) {
      list.push({
        char: "/",
        title: labels.commandsHeading,
        icon: <SlashIcon />,
        tone: "chart-2",
        position: "start",
        pattern: COMMAND_PATTERN,
        items: commandSource,
        insert: onCommand ? "none" : "text",
        onSelect: onCommand ? (item) => onCommand(item.data as PromptCommandItem) : undefined,
        empty: labels.commandsEmpty,
        showChar: true,
        mono: true,
      });
    }
    return list;
  }, [
    triggersProp,
    mentions,
    commandSource,
    onCommand,
    labels.mentionsHeading,
    labels.mentionsEmpty,
    labels.commandsHeading,
    labels.commandsEmpty,
  ]);

  const emit = useCallback((next: PromptDraft) => {
    lastEmitted.current = next;
    if (!latest.current.controlled) setInner(next);
    latest.current.onValueChange?.(next);
  }, []);

  const setHasText = composer?.setHasText;
  useEffect(() => {
    setHasText?.(draft.text.trim() !== "");
  }, [draft.text, setHasText]);

  const iconFor = useCallback(
    (kind: string | undefined) => (kind && kind in kindIcons ? kind : "default"),
    [kindIcons],
  );

  const chipElement = useCallback(
    (mention: PromptMentionItem, icon?: Element | null): HTMLElement => {
      const chip = document.createElement("span");
      const tone = (mention as PromptTriggerItem).tone ?? KIND_TONES[mention.kind ?? ""] ?? "primary";
      chip.className = CHIP_CLASS;
      chip.style.setProperty("--tone", toneColor(tone));
      chip.setAttribute("contenteditable", "false");
      chip.dataset.slot = "prompt-input-mention";
      chip.dataset.kind = mention.kind ?? "default";
      chip.title = mention.detail ? `${mention.label} · ${mention.detail}` : mention.label;
      const svg = icon ?? stencil.current?.querySelector(`[data-icon="${iconFor(mention.kind)}"] > svg`);
      if (svg) {
        const copy = svg.cloneNode(true) as SVGElement;
        copy.setAttribute("aria-hidden", "true");
        copy.removeAttribute("class");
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
    renderDraft(element, draft, (mention) => chipElement(mention));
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
    (insert: PromptDraft, icon?: Element | null) => {
      if (insert.mentions.length === 0) {
        insertText(insert.text);
        return;
      }
      // Chips go in as nodes: `insertHTML` drops a trailing space and varies between engines.
      const scratch = document.createElement("div");
      renderDraft(scratch, insert, (mention) => chipElement(mention, icon));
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
    (start: number, end: number, insert: PromptDraft, icon?: Element | null) => {
      root.current?.focus();
      select(start, end);
      insertDraft(insert, icon);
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
        sent.current = latest.current.draft;
        root.current?.replaceChildren();
        emit(EMPTY_DRAFT);
      },
      restore: () => {
        if (!root.current || !sent.current || latest.current.draft.text !== "") return;
        renderDraft(root.current, sent.current, (mention) => chipElement(mention));
        emit(sent.current);
      },
    });
  }, [bind, emit, chipElement]);

  // ── The menu ────────────────────────────────────────────────────────────────
  const match = caret === undefined ? undefined : findTriggerMatch(draft.text.slice(0, caret), triggers);
  const matchKey = match ? `${match.char}:${match.start}` : undefined;
  const live = match && dismissed !== matchKey ? match : undefined;
  const trigger = live ? triggers.find((t) => t.char === live.char) : undefined;
  const query = live?.query;
  const { items, searching } = useTriggerItems(trigger, query);

  const options: PromptMenuOption[] = useMemo(() => {
    if (!trigger) return [];
    return items.map((item) => {
      const tone = item.tone ?? KIND_TONES[item.kind ?? ""] ?? trigger.tone;
      const render = trigger.renderItem;
      return {
        id: item.id,
        title: trigger.showChar ? `${trigger.char}${item.label}` : item.label,
        detail: item.detail,
        hint: item.hint,
        icon: item.icon ?? (item.kind ? kindIcons[iconFor(item.kind)] : (trigger.icon ?? kindIcons.default)),
        section: item.group,
        disabled: item.disabled,
        mono: trigger.mono ?? (item.kind === "file" || item.kind === "folder"),
        tone,
        render: render ? ({ active: isActive }) => render(item, { active: isActive, query: query ?? "" }) : undefined,
      };
    });
  }, [trigger, items, kindIcons, iconFor, query]);

  // A query with spaces that finds nothing is prose, not a search: the menu steps aside.
  const open = trigger !== undefined && !(query?.includes(" ") && options.length === 0 && !searching);
  const triggerKey = live ? `${live.char}:${live.start}:${live.query}` : "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: back to the first row when the query changes.
  useEffect(() => setActive(0), [triggerKey]);
  useEffect(() => {
    if (match === undefined) setDismissed(undefined);
  }, [match]);

  const pick = (index: number) => {
    if (!trigger || !live || caret === undefined) return;
    const item = items[index];
    if (!item || item.disabled) return;
    const mode = trigger.insert ?? "chip";
    if (mode === "chip") {
      const icon = document.getElementById(promptMenuOptionId(listId, index))?.querySelector("svg");
      const tone = item.tone ?? KIND_TONES[item.kind ?? ""] ?? trigger.tone;
      const mention: PromptTriggerItem = { ...item, tone, value: item.value ?? `${trigger.char}${item.label}` };
      replace(live.start, caret, { text: `${OBJECT} `, mentions: [mention] }, icon);
    } else if (mode === "none") {
      replace(live.start, caret, EMPTY_DRAFT);
    } else {
      const text = typeof mode === "function" ? mode(item) : (item.value ?? `${trigger.char}${item.label}`);
      replace(live.start, caret, { text: `${text} `, mentions: [] });
    }
    trigger.onSelect?.(item, live.query);
  };

  // The menu sits at the trigger character; on a phone it spans the composer, like a sheet.
  const anchorRef = useRef({
    getBoundingClientRect: () => root.current?.getBoundingClientRect() ?? new DOMRect(),
  });
  anchorRef.current.getBoundingClientRect = () => {
    const element = root.current;
    const fallback = element?.getBoundingClientRect() ?? new DOMRect();
    if (!element || !live) return fallback;
    if (window.matchMedia?.("(max-width: 639px)").matches) {
      const surface = element.closest("[data-slot=prompt-input-surface]") ?? element;
      return surface.getBoundingClientRect();
    }
    const position = positionOf(element, live.start);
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
    if (open && live) {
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
      if (event.key === "Escape") {
        event.preventDefault();
        setDismissed(`${live.char}:${live.start}`);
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
      // While an answer streams the draft waits, unless the composer queues.
      if (!form || submit?.disabled || (composer?.busy && !composer.queue)) return;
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

  const heading = trigger ? (
    <>
      <span
        aria-hidden
        className="flex size-5 items-center justify-center rounded-(--badge-radius) bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] text-(--tone) [&_svg]:size-3"
      >
        {trigger.icon ?? <span className="font-mono font-semibold text-2xs leading-none">{trigger.char}</span>}
      </span>
      <span className="font-medium text-foreground">{trigger.title ?? trigger.char}</span>
      {query ? <span className="min-w-0 truncate text-subtle-foreground">“{query}”</span> : null}
    </>
  ) : null;

  return (
    <PopoverPrimitive.Root open={open}>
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
          data-slot="prompt-input-control"
          contentEditable={!disabled}
          suppressContentEditableWarning
          spellCheck
          data-placeholder={placeholder}
          data-empty={draft.text === "" || undefined}
          className={cn(
            "max-h-[min(40dvh,15rem)] min-h-12 w-full cursor-text overflow-y-auto whitespace-pre-wrap break-words px-4 pt-3.5 pb-1.5 text-base leading-relaxed outline-none sm:text-[0.9375rem]",
            "data-empty:before:pointer-events-none data-empty:before:absolute data-empty:before:text-subtle-foreground data-empty:before:content-[attr(data-placeholder)]",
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
      {open && trigger ? (
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner
            className="z-50"
            side="top"
            align="start"
            sideOffset={8}
            collisionPadding={8}
            anchor={anchorRef.current}
          >
            <PopoverPrimitive.Popup
              data-slot="prompt-input-menu-content"
              data-effect={fx}
              initialFocus={false}
              finalFocus={false}
              style={
                {
                  "--tone": toneColor(trigger.tone ?? "primary"),
                  "--radix-popper-anchor-width": "var(--anchor-width)",
                } as React.CSSProperties
              }
              render={renderPart("div", {}, openState)}
              className={cn(
                "z-50 w-[min(22rem,calc(100vw-1rem))] overflow-hidden rounded-[calc(var(--overlay-radius)+0.25rem)] border border-line bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay outline-hidden",
                "max-sm:w-(--radix-popper-anchor-width)",
                "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-1 data-[state=open]:duration-fast motion-reduced:data-[state=open]:slide-in-from-bottom-0 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0",
                fx === "glass" && effectClass("glass"),
                menuClassName,
              )}
            >
              <PromptInputMenu
                listId={listId}
                label={trigger.title ?? labels.menu}
                options={options}
                active={active}
                query={query}
                searching={searching}
                heading={heading}
                tone={trigger.tone ?? "primary"}
                effect={fx}
                labels={labels}
                empty={trigger.empty ?? labels.empty}
                onPick={pick}
                onHover={setActive}
              />
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      ) : null}
    </PopoverPrimitive.Root>
  );
}

export { PromptInputEditor };
