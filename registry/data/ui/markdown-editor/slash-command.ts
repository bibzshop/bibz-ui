import type { Completion, CompletionSource } from "@codemirror/autocomplete";
import type { ChangeSpec } from "@codemirror/state";

/**
 * A slash command the user can pick from the `/` menu.
 *
 * - `trigger` is what the user types after `/` (e.g. `h1`, `bullet`).
 * - `label` is the human-readable entry in the menu.
 * - `description` shows under the label.
 * - `section` groups commands in the popover (Basic / Format / Lists / Insert).
 * - `apply` is the string inserted into the document on selection. The
 *   cursor is placed at the END of the inserted text by default; some
 *   commands override with `cursorOffset` to leave the cursor inside the
 *   inserted template (e.g. inside `[[]]`). A command that must touch more
 *   than the typed range (a footnote adds its definition at the end of the
 *   note) passes a function instead.
 */
export interface SlashCommand {
  readonly trigger: string;
  readonly label: string;
  readonly description: string;
  readonly section: "Basic" | "Format" | "Lists" | "Insert";
  readonly apply: string | SlashEdit;
  readonly cursorOffset?: number;
  readonly icon?: string;
}

/**
 * Computes the edit for a command that does more than insert at the cursor.
 * `from`..`to` is the typed `/trigger`; `cursor` is in the NEW document.
 */
export type SlashEdit = (ctx: { readonly doc: string; readonly from: number; readonly to: number }) => {
  readonly changes: readonly ChangeSpec[];
  readonly cursor: number;
};

/** `[^n]` at the cursor, `[^n]: ` appended to the note, cursor on the latter. */
export const insertFootnote: SlashEdit = ({ doc, from, to }) => {
  const used = [...doc.matchAll(/\[\^(\d+)\]/g)].map((m) => Number(m[1]));
  const n = used.length === 0 ? 1 : Math.max(...used) + 1;
  const ref = `[^${n}]`;
  const tail = doc.endsWith("\n") ? "\n" : "\n\n";
  const def = `${tail}[^${n}]: `;
  const newLength = doc.length - (to - from) + ref.length + def.length;
  return {
    changes: [
      { from, to, insert: ref },
      { from: doc.length, insert: def },
    ],
    cursor: newLength,
  };
};

/**
 * Extended completion object holding slash command metadata for custom UI rendering.
 */
export interface SlashCompletion extends Completion {
  readonly command?: SlashCommand;
  readonly description?: string;
  readonly iconId?: string;
}

/**
 * The generic markdown slash commands. Order is the default order shown in
 * the popover (filtering + sorting then takes over based on the typed query).
 *
 * App-specific commands (`[[wiki]]`, `#tag`) are NOT here: an app
 * passes its own list to `MarkdownEditor` — typically
 * `[...MARKDOWN_SLASH_COMMANDS, ...mine]` — and `createSlashCommandSource`
 * builds the source for it.
 */
export const MARKDOWN_SLASH_COMMANDS: readonly SlashCommand[] = [
  // Basic blocks
  {
    trigger: "h1",
    label: "Heading 1",
    description: "Big section title",
    section: "Basic",
    apply: "# ",
    icon: "h1",
  },
  {
    trigger: "h2",
    label: "Heading 2",
    description: "Medium section title",
    section: "Basic",
    apply: "## ",
    icon: "h2",
  },
  {
    trigger: "h3",
    label: "Heading 3",
    description: "Small section title",
    section: "Basic",
    apply: "### ",
    icon: "h3",
  },
  {
    trigger: "quote",
    label: "Quote",
    description: "Indented blockquote",
    section: "Basic",
    apply: "> ",
    icon: "quote",
  },
  {
    trigger: "code",
    label: "Code block",
    description: "Fenced code block",
    section: "Basic",
    apply: "```\n\n```",
    cursorOffset: -4,
    icon: "code",
  },
  {
    trigger: "divider",
    label: "Divider",
    description: "Horizontal rule",
    section: "Basic",
    apply: "\n---\n",
    icon: "divider",
  },

  // Inline formatting — each leaves the cursor between the markers.
  {
    trigger: "bold",
    label: "Bold",
    description: "**Strong** text",
    section: "Format",
    apply: "****",
    cursorOffset: -2,
    icon: "bold",
  },
  {
    trigger: "italic",
    label: "Italic",
    description: "*Emphasised* text",
    section: "Format",
    apply: "**",
    cursorOffset: -1,
    icon: "italic",
  },
  {
    trigger: "strike",
    label: "Strikethrough",
    description: "~~Crossed out~~ text",
    section: "Format",
    apply: "~~~~",
    cursorOffset: -2,
    icon: "strike",
  },
  {
    trigger: "highlight",
    label: "Highlight",
    description: "==Marked== text",
    section: "Format",
    apply: "====",
    cursorOffset: -2,
    icon: "highlight",
  },
  {
    trigger: "inline-code",
    label: "Inline code",
    description: "`code` in a sentence",
    section: "Format",
    apply: "``",
    cursorOffset: -1,
    icon: "inlinecode",
  },
  {
    trigger: "sub",
    label: "Subscript",
    description: "H~2~O",
    section: "Format",
    apply: "~~",
    cursorOffset: -1,
    icon: "sub",
  },
  {
    trigger: "sup",
    label: "Superscript",
    description: "X^2^",
    section: "Format",
    apply: "^^",
    cursorOffset: -1,
    icon: "sup",
  },

  // Lists
  {
    trigger: "bullet",
    label: "Bulleted list",
    description: "Unordered list item",
    section: "Lists",
    apply: "- ",
    icon: "bullet",
  },
  {
    trigger: "numbered",
    label: "Numbered list",
    description: "Ordered list item",
    section: "Lists",
    apply: "1. ",
    icon: "numbered",
  },
  {
    trigger: "todo",
    label: "To-do",
    description: "Task with checkbox",
    section: "Lists",
    apply: "- [ ] ",
    icon: "todo",
  },
  {
    trigger: "definition",
    label: "Definition list",
    description: "Term and its definition",
    section: "Lists",
    apply: "term\n: definition",
    icon: "deflist",
  },

  // Insert
  {
    trigger: "link",
    label: "Link",
    description: "[title](https://…)",
    section: "Insert",
    apply: "[](https://)",
    cursorOffset: -11,
    icon: "link",
  },
  {
    trigger: "image",
    label: "Image",
    description: "![alt](image.jpg)",
    section: "Insert",
    apply: "![](https://)",
    cursorOffset: -11,
    icon: "image",
  },
  {
    trigger: "table",
    label: "Table",
    description: "Two-column table",
    section: "Insert",
    apply: "| Column | Column |\n| ------ | ------ |\n|        |        |\n",
    icon: "table",
  },
  {
    trigger: "footnote",
    label: "Footnote",
    description: "Numbered note at the end",
    section: "Insert",
    apply: insertFootnote,
    icon: "footnote",
  },
];

/**
 * Pure helper — turn a `SlashCommand` into a CodeMirror `Completion`,
 * positioning the cursor correctly via `apply`'s `cursorOffset`.
 *
 * Exposed for testing — the source itself is one line over `SLASH_COMMANDS`.
 */
export const toCompletion = (cmd: SlashCommand): SlashCompletion => {
  const detail = `/${cmd.trigger}`;
  return {
    // `label` is what CodeMirror FILTERS on, not what it shows. In
    // `sortOptions` it runs `FuzzyMatcher(pattern).match(option.label)`
    // where `pattern = state.sliceDoc(result.from, result.to)` — and our
    // result anchors `from` on the `/`, so the pattern is "/" or "/h1",
    // slash included. A human label like "Heading 1" contains no "/", so
    // every option failed the match, `sortOptions` returned [], and
    // `CompletionDialog.build` returned null — the source fired but no
    // popover was ever built. Match on the trigger, display the label.
    label: detail,
    displayLabel: cmd.label,
    detail,
    section: cmd.section,
    type: cmd.section === "Insert" ? "variable" : "keyword",
    command: cmd,
    description: cmd.description,
    iconId: cmd.icon ?? cmd.trigger,
    // Replace ONLY the matched range (`from`..`to` — the `/trigger`
    // text). CodeMirror passes the range when apply is a function; the
    // default behavior of replacing with `label` would clobber the
    // typed `/h1` with the human label "Heading 1", which is wrong.
    apply: (view, _completion, from, to) => {
      if (typeof cmd.apply === "function") {
        const edit = cmd.apply({ doc: view.state.doc.toString(), from, to });
        view.dispatch({
          changes: [...edit.changes],
          selection: { anchor: edit.cursor },
          scrollIntoView: true,
        });
        return;
      }
      const insert = cmd.apply;
      const cursorFromEnd = cmd.cursorOffset ?? 0;
      const cursorPos = from + insert.length + cursorFromEnd;
      view.dispatch({
        changes: { from, to, insert },
        selection: { anchor: cursorPos, head: cursorPos },
      });
    },
  };
};

/**
 * CodeMirror completion source for a `/` slash menu over `commands`.
 *
 * Activation rules:
 * - Fires when `/` is the first char of the line, OR preceded by whitespace,
 *   OR preceded by `(` / `{` / `[` (markdown link openers — the user wants
 *   to insert a block right after).
 * - This avoids triggering on URLs (`https://`), inline code, or escape
 *   sequences — same rule Obsidian uses.
 *
 * The source returns the full command list; CodeMirror's default filtering
 * handles the typed query. `validFor` covers the query shape `/...` so the
 * popover stays cached while typing.
 */
export const createSlashCommandSource =
  (commands: readonly SlashCommand[]): CompletionSource =>
  (context) => {
    const before = context.matchBefore(/\/[\w-]*/);
    if (before === null) {
      return null;
    }
    const docText = context.state.doc.toString();
    const charBefore = before.from > 0 ? docText[before.from - 1] : " ";
    const isStartOfDoc = before.from === 0;
    const isAfterWhitespace = isStartOfDoc || /\s/.test(charBefore ?? "");
    const isAfterMarkdownPunct = /[({[]$/.test(charBefore ?? "");
    if (!isAfterWhitespace && !isAfterMarkdownPunct) {
      return null;
    }
    return {
      from: before.from,
      options: commands.map(toCompletion),
      validFor: /^\/[\w-]*$/,
    };
  };

/** The slash source over the generic markdown commands. */
export const slashCommandSource: CompletionSource = createSlashCommandSource(MARKDOWN_SLASH_COMMANDS);
