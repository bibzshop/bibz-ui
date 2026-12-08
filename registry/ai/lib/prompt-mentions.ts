/**
 * The logic behind the prompt editor's `@` mentions and `/` commands, without React: the draft
 * model (text where each chip is one OBJECT character), the trigger under the caret, the fuzzy
 * score of a name, and the DOM of a contenteditable read as a draft and back. Copied from Maestro
 * (`apps/web/src/features/session/chat/{trigger,prompt-dom,mentions}.ts`, `chat-next/match-score.ts`).
 */
import type { ReactNode } from "react";

/** The character a chip stands for in the draft text. */
export const OBJECT = "￼";

/** Something that can be mentioned: a file, an agent, a person, a doc… */
export interface PromptMentionItem {
  id: string;
  /** Shown in the menu and on the chip. */
  label: string;
  /** "file", "image", "folder", "agent", "user"… picks the chip icon. */
  kind?: string;
  /** A second, muted line (a folder, a description). */
  detail?: string;
  /** The menu heading the item sits under. */
  group?: string;
  icon?: ReactNode;
  /** Written in the sent text in place of the chip; defaults to `@label`. */
  value?: string;
  disabled?: boolean;
}

/** A `/` command. */
export interface PromptCommandItem {
  /** The command name, typed after `/`. */
  name: string;
  description?: string;
  group?: string;
  icon?: ReactNode;
  /** Shown at the right of the row (a key hint, an argument shape). */
  hint?: string;
  disabled?: boolean;
}

export interface PromptDraft {
  text: string;
  mentions: PromptMentionItem[];
}

export const EMPTY_DRAFT: PromptDraft = { text: "", mentions: [] };

/** The text to send: each chip becomes its `value` (or `@label`). */
export function draftToText(draft: PromptDraft): string {
  let index = 0;
  return draft.text.replace(/￼/g, () => {
    const mention = draft.mentions[index++];
    return mention ? (mention.value ?? `@${mention.label}`) : "";
  });
}

// ── Trigger ───────────────────────────────────────────────────────────────────

export type PromptTrigger =
  | { kind: "command"; start: number; query: string }
  | { kind: "mention"; start: number; query: string };

/** Past this length, the person is writing: the menu stops following. */
export const MAX_QUERY = 40;

function startsWord(before: string, index: number): boolean {
  if (index === 0) return true;
  const previous = before[index - 1] ?? "";
  return previous === OBJECT || /[\s(«"'“‘[]/u.test(previous);
}

/**
 * The trigger at the caret, or undefined. `before` is the draft text up to the caret.
 * `/name` only counts at the start of the message (a path like `/Users/…` is not a command);
 * `@` counts at the start of any word.
 */
export function findTrigger(before: string): PromptTrigger | undefined {
  const lineStart = before.lastIndexOf("\n") + 1;
  for (let index = before.length - 1; index >= lineStart; index--) {
    const char = before[index];
    if (char === OBJECT) return undefined;
    if ((char !== "/" && char !== "@") || !startsWord(before, index)) continue;
    const after = before.slice(index + 1);
    if (after.length > MAX_QUERY) return undefined;
    if (char === "/") {
      if (index !== 0) continue;
      return /^[\p{L}\p{N}:_-]*$/u.test(after) ? { kind: "command", start: 0, query: after } : undefined;
    }
    if (after.startsWith(" ") || after.includes("  ")) continue;
    return { kind: "mention", start: index, query: after };
  }
  return undefined;
}

/**
 * How well a name matches a query: prefix (0), start of a segment (1, `itc:review` for `rev`),
 * substring (2), letters in order (3); undefined when it does not match.
 */
export function matchScore(name: string, query: string): number | undefined {
  const q = query.toLowerCase();
  if (q === "") return 0;
  const n = name.toLowerCase();
  if (n.startsWith(q)) return 0;
  if (n.split(/[:\-_/. ]/).some((part) => part.startsWith(q))) return 1;
  if (n.includes(q)) return 2;
  let at = 0;
  for (const ch of q) {
    at = n.indexOf(ch, at);
    if (at < 0) return undefined;
    at += 1;
  }
  return 3;
}

/** The items matching a query, best first, original order among equals. */
export function rankItems<T>(items: readonly T[], query: string, nameOf: (item: T) => string, limit = 50): T[] {
  return items
    .map((item, order) => ({ item, order, score: matchScore(nameOf(item), query) }))
    .filter((entry): entry is { item: T; order: number; score: number } => entry.score !== undefined)
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map((entry) => entry.item);
}

// ── DOM ───────────────────────────────────────────────────────────────────────
// A text node is text, a chip (`[data-mention]`) counts as one OBJECT, a `<br>` or the start of a
// block is a line break. A last `<br>` only holds the caret on an empty line: it does not count.

type Token =
  | { kind: "text"; node: Text; length: number }
  | { kind: "chip"; node: HTMLElement; id: string }
  | { kind: "break"; node: HTMLElement }
  | { kind: "block"; node: HTMLElement };

const BLOCKS = new Set(["DIV", "P", "LI"]);

function tokens(root: Node): Token[] {
  const list: Token[] = [];
  const visit = (node: Node): void => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child as Text;
        if (text.data !== "") list.push({ kind: "text", node: text, length: text.data.length });
      } else if (child instanceof HTMLElement) {
        const id = child.dataset.mention;
        if (id !== undefined) list.push({ kind: "chip", node: child, id });
        else if (child.tagName === "BR") list.push({ kind: "break", node: child });
        else {
          if (BLOCKS.has(child.tagName) && list.length > 0) list.push({ kind: "block", node: child });
          visit(child);
        }
      }
    }
  };
  visit(root);
  if (list.at(-1)?.kind === "break") list.pop();
  return list;
}

const NBSP = / /g;

/** The draft an editor shows. A chip unknown to the registry, or a stray OBJECT, is dropped. */
export function readDraft(root: Node, registry: ReadonlyMap<string, PromptMentionItem>): PromptDraft {
  let text = "";
  const mentions: PromptMentionItem[] = [];
  for (const token of tokens(root)) {
    if (token.kind === "text") text += token.node.data.replace(NBSP, " ").replaceAll(OBJECT, "");
    else if (token.kind !== "chip") text += "\n";
    else {
      const mention = registry.get(token.id);
      if (mention !== undefined) {
        text += OBJECT;
        mentions.push(mention);
      }
    }
  }
  return { text, mentions };
}

function indexOf(node: Node): number {
  return Array.prototype.indexOf.call(node.parentNode?.childNodes ?? [], node);
}

/** The draft offset of a DOM position (a selection's focus, for instance). */
export function offsetOf(root: Node, node: Node, offset: number): number {
  const caret = document.createRange();
  try {
    caret.setStart(node, offset);
  } catch {
    return 0;
  }
  caret.collapse(true);
  let total = 0;
  for (const token of tokens(root)) {
    if (token.kind === "text") {
      if (token.node === node) return total + Math.min(offset, token.length);
      if (caret.comparePoint(token.node, token.length) > 0) return total;
      total += token.length;
      continue;
    }
    const [point, at] = token.kind === "block" ? [token.node, 0] : [token.node.parentNode, indexOf(token.node) + 1];
    if (point === null || caret.comparePoint(point, at) > 0) return total;
    total += 1;
  }
  return total;
}

/** The DOM position of a draft offset, for the caret or a selection. */
export function positionOf(root: Node, offset: number): { node: Node; offset: number } {
  let remaining = Math.max(0, offset);
  for (const token of tokens(root)) {
    if (token.kind === "text") {
      if (remaining <= token.length) return { node: token.node, offset: remaining };
      remaining -= token.length;
      continue;
    }
    const parent = token.node.parentNode ?? root;
    const index = indexOf(token.node);
    if (remaining === 0) return { node: parent, offset: index };
    remaining -= 1;
    if (remaining === 0) {
      return token.kind === "block" ? { node: token.node, offset: 0 } : { node: parent, offset: index + 1 };
    }
  }
  return { node: root, offset: root.childNodes.length };
}

/** Writes a draft into an editor; each chip is built by the caller. */
export function renderDraft(
  root: HTMLElement,
  draft: PromptDraft,
  chip: (mention: PromptMentionItem) => HTMLElement,
): void {
  const fragment = document.createDocumentFragment();
  let index = 0;
  draft.text.split("\n").forEach((line, lineIndex) => {
    if (lineIndex > 0) fragment.append(document.createElement("br"));
    line.split(OBJECT).forEach((chunk, chunkIndex) => {
      if (chunkIndex > 0) {
        const mention = draft.mentions[index++];
        if (mention !== undefined) fragment.append(chip(mention));
      }
      if (chunk !== "") fragment.append(document.createTextNode(chunk));
    });
  });
  if (draft.text.endsWith("\n")) fragment.append(document.createElement("br"));
  root.replaceChildren(fragment);
}
