/**
 * The logic behind the prompt editor's trigger menus (`@` mentions, `/` commands, any character a
 * trigger declares), without React: the draft model (text where each chip is one OBJECT
 * character), the trigger under the caret (`findTriggerMatch`), the fuzzy score of a name and its
 * keywords, the tones of chips and rows, and the DOM of a contenteditable read as a draft and back.
 * Copied from Maestro (`apps/web/src/features/session/chat/{trigger,prompt-dom,mentions}.ts`, `chat-next/match-score.ts`).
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

/**
 * A row of any trigger menu (`#` issues, `:` emoji, `!` actions…): a mention item plus what a
 * menu row can show. Picked as a chip, it becomes a mention whose `value` defaults to
 * `<char><label>`.
 */
export interface PromptTriggerItem extends PromptMentionItem {
  /** At the right of the row (a key, a count, an argument shape). */
  hint?: string;
  /** Other names the fuzzy search matches ("bug" for an issue titled "Crash on save"). */
  keywords?: readonly string[];
  /** The row's and the chip's colour; defaults to the trigger's, then the `kind`'s. */
  tone?: PromptTone;
  /** Your payload, handed back to `onSelect`. */
  data?: unknown;
}

/** A colour role, never a raw colour: the menus and chips mix it with the surface. */
export type PromptTone =
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "destructive"
  | "muted"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";

/** The CSS colour of a tone, for a `--tone` custom property. */
export function toneColor(tone: PromptTone | undefined): string {
  if (tone === undefined || tone === "muted") return "var(--muted-foreground)";
  return `var(--${tone})`;
}

/** The tone of a mention `kind` when neither the item nor its trigger sets one. */
export const KIND_TONES: Readonly<Record<string, PromptTone>> = {
  file: "info",
  folder: "info",
  image: "chart-2",
  agent: "chart-1",
  user: "success",
  person: "success",
  command: "chart-2",
  issue: "warning",
  doc: "chart-4",
};

// ── Trigger ───────────────────────────────────────────────────────────────────

export type PromptTrigger =
  | { kind: "command"; start: number; query: string }
  | { kind: "mention"; start: number; query: string };

/** How a trigger character is recognised in the draft. */
export interface PromptTriggerRule {
  /** One character: `@`, `/`, `#`, `!`, `:`… */
  char: string;
  /** `word` (default): at the start of any word. `start`: only at the start of the message. */
  position?: "word" | "start";
  /** The query may hold single spaces (`@Ada Lovelace`). Default false: a space closes the menu. */
  allowSpaces?: boolean;
  /** The query must match this, or the trigger does not count (`/[\p{L}\p{N}_-]*`). */
  pattern?: RegExp;
}

export interface PromptTriggerMatch {
  char: string;
  /** The offset of the trigger character in the draft text. */
  start: number;
  /** What follows it, up to the caret. */
  query: string;
}

/** Past this length, the person is writing: the menu stops following. */
export const MAX_QUERY = 40;

function startsWord(before: string, index: number): boolean {
  if (index === 0) return true;
  const previous = before[index - 1] ?? "";
  return previous === OBJECT || /[\s(«"'“‘[]/u.test(previous);
}

/**
 * The trigger at the caret among `rules`, or undefined. `before` is the draft text up to the
 * caret. The nearest trigger character at the start of a word wins; a chip, a line break or a
 * query past `MAX_QUERY` ends the search.
 */
export function findTriggerMatch(before: string, rules: readonly PromptTriggerRule[]): PromptTriggerMatch | undefined {
  const byChar = new Map(rules.map((rule) => [rule.char, rule]));
  const lineStart = before.lastIndexOf("\n") + 1;
  for (let index = before.length - 1; index >= lineStart; index--) {
    const char = before[index] ?? "";
    if (char === OBJECT) return undefined;
    const rule = byChar.get(char);
    if (rule === undefined || !startsWord(before, index)) continue;
    const after = before.slice(index + 1);
    if (after.length > MAX_QUERY) return undefined;
    if (rule.position === "start") {
      if (index !== 0) continue;
      return rule.pattern === undefined || rule.pattern.test(after) ? { char, start: 0, query: after } : undefined;
    }
    if (rule.allowSpaces) {
      if (after.startsWith(" ") || after.includes("  ")) continue;
    } else if (/\s/u.test(after)) {
      continue;
    }
    if (rule.pattern !== undefined && !rule.pattern.test(after)) continue;
    return { char, start: index, query: after };
  }
  return undefined;
}

const COMPAT_RULES: readonly PromptTriggerRule[] = [
  { char: "/", position: "start", pattern: /^[\p{L}\p{N}:_-]*$/u },
  { char: "@", allowSpaces: true },
];

/**
 * The `@` mention or `/` command at the caret, or undefined. `/name` only counts at the start of
 * the message (a path like `/Users/…` is not a command); `@` counts at the start of any word.
 */
export function findTrigger(before: string): PromptTrigger | undefined {
  const match = findTriggerMatch(before, COMPAT_RULES);
  if (match === undefined) return undefined;
  return { kind: match.char === "/" ? "command" : "mention", start: match.start, query: match.query };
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

/** Trigger items ranked by their label, then their keywords (a keyword hit ranks one step lower). */
export function rankTriggerItems<T extends PromptTriggerItem>(items: readonly T[], query: string, limit = 50): T[] {
  const scoreOf = (item: T): number | undefined => {
    let best = matchScore(item.label, query);
    for (const keyword of item.keywords ?? []) {
      const score = matchScore(keyword, query);
      if (score !== undefined && (best === undefined || score + 1 < best)) best = score + 1;
    }
    return best;
  };
  return items
    .map((item, order) => ({ item, order, score: scoreOf(item) }))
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
