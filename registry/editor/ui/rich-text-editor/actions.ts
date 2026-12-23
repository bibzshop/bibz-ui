/**
 * Editor actions — one description of each command (label, icon, shortcut,
 * active and available state, run) shared by the toolbar, the bubble and
 * floating menus and the slash menu. A feature item adds its own
 * (`tableActions`, `calloutActions`…); pass any list where actions are taken.
 */
import type { Editor } from "@tiptap/react";

import {
  Bold,
  Code,
  CodeXml,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  type IconComponent,
  Italic,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  TextAlignStart,
  Underline,
  Undo2,
} from "@/registry/core/lib/icons";

export interface EditorAction {
  id: string;
  label: string;
  /** A short line for the slash and insert menus. */
  description?: string;
  icon: IconComponent;
  /** Shown in tooltips, e.g. `Mod-B`. */
  shortcut?: string;
  /** What one types to get it (`#`, `-`), shown at the end of its row in the slash menu. */
  markdown?: string;
  /** Extra words the slash menu matches. */
  keywords?: string[];
  /** A heading for menus that group their actions. */
  group?: string;
  /** False when the editor lacks the extension the action needs. */
  isAvailable?: (editor: Editor) => boolean;
  isActive?: (editor: Editor) => boolean;
  canRun?: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

/** True when the schema has this node or mark. */
export const hasExtension = (editor: Editor, name: string) =>
  Boolean(editor.schema.nodes[name] ?? editor.schema.marks[name]);

export const isActionAvailable = (editor: Editor, action: EditorAction) =>
  action.isAvailable ? action.isAvailable(editor) : true;

const mark = (
  id: string,
  label: string,
  icon: IconComponent,
  shortcut: string,
  toggle: (editor: Editor) => boolean,
): EditorAction => ({
  id,
  label,
  icon,
  shortcut,
  group: "Format",
  isAvailable: (e) => hasExtension(e, id),
  isActive: (e) => e.isActive(id),
  canRun: (e) => e.isEditable && !e.isActive("codeBlock"),
  run: (e) => {
    toggle(e);
  },
});

export const markActions: EditorAction[] = [
  mark("bold", "Bold", Bold, "Mod-B", (e) => e.chain().focus().toggleBold().run()),
  mark("italic", "Italic", Italic, "Mod-I", (e) => e.chain().focus().toggleItalic().run()),
  mark("underline", "Underline", Underline, "Mod-U", (e) => e.chain().focus().toggleUnderline().run()),
  mark("strike", "Strikethrough", Strikethrough, "Mod-Shift-S", (e) => e.chain().focus().toggleStrike().run()),
  mark("code", "Inline code", Code, "Mod-E", (e) => e.chain().focus().toggleCode().run()),
  mark("highlight", "Highlight", Highlighter, "Mod-Shift-H", (e) => e.chain().focus().toggleHighlight().run()),
];

const heading = (level: 1 | 2 | 3, icon: IconComponent): EditorAction => ({
  id: `heading${level}`,
  label: `Heading ${level}`,
  description: ["Big section title", "Medium section title", "Small section title"][level - 1],
  icon,
  shortcut: `Mod-Alt-${level}`,
  markdown: "#".repeat(level),
  keywords: [`h${level}`, "title", "heading"],
  group: "Basic blocks",
  isAvailable: (e) => hasExtension(e, "heading"),
  isActive: (e) => e.isActive("heading", { level }),
  run: (e) => e.chain().focus().toggleHeading({ level }).run(),
});

export const blockActions: EditorAction[] = [
  {
    id: "paragraph",
    label: "Text",
    description: "Plain paragraph",
    icon: Pilcrow,
    shortcut: "Mod-Alt-0",
    keywords: ["paragraph", "p", "text"],
    group: "Basic blocks",
    isActive: (e) => e.isActive("paragraph") && !e.isActive("bulletList") && !e.isActive("orderedList"),
    run: (e) => e.chain().focus().clearNodes().setParagraph().run(),
  },
  heading(1, Heading1),
  heading(2, Heading2),
  heading(3, Heading3),
  {
    id: "bulletList",
    label: "Bulleted list",
    description: "A simple list",
    icon: List,
    shortcut: "Mod-Shift-8",
    markdown: "-",
    keywords: ["ul", "bullet", "list"],
    group: "Basic blocks",
    isAvailable: (e) => hasExtension(e, "bulletList"),
    isActive: (e) => e.isActive("bulletList"),
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    id: "orderedList",
    label: "Numbered list",
    description: "A list with numbers",
    icon: ListOrdered,
    shortcut: "Mod-Shift-7",
    markdown: "1.",
    keywords: ["ol", "numbered", "ordered"],
    group: "Basic blocks",
    isAvailable: (e) => hasExtension(e, "orderedList"),
    isActive: (e) => e.isActive("orderedList"),
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    id: "blockquote",
    label: "Quote",
    description: "Capture a quotation",
    icon: Quote,
    shortcut: "Mod-Shift-B",
    markdown: ">",
    keywords: ["blockquote", "citation"],
    group: "Basic blocks",
    isAvailable: (e) => hasExtension(e, "blockquote"),
    isActive: (e) => e.isActive("blockquote"),
    run: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    id: "codeBlock",
    label: "Code block",
    description: "Code with a monospace face",
    icon: CodeXml,
    shortcut: "Mod-Alt-C",
    markdown: "```",
    keywords: ["code", "pre", "snippet"],
    group: "Basic blocks",
    isAvailable: (e) => hasExtension(e, "codeBlock"),
    isActive: (e) => e.isActive("codeBlock"),
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
];

export const dividerAction: EditorAction = {
  id: "horizontalRule",
  label: "Divider",
  description: "A line between sections",
  icon: Minus,
  markdown: "---",
  keywords: ["hr", "separator", "rule", "line"],
  group: "Basic blocks",
  isAvailable: (e) => hasExtension(e, "horizontalRule"),
  run: (e) => e.chain().focus().setHorizontalRule().run(),
};

/** What the slash and floating menus insert by default. */
export const insertActions: EditorAction[] = [...blockActions, dividerAction];

const align = (value: "left" | "center" | "right" | "justify", label: string, icon: IconComponent): EditorAction => ({
  id: `align-${value}`,
  label,
  icon,
  group: "Alignment",
  isAvailable: (e) => e.extensionManager.extensions.some((x) => x.name === "textAlign"),
  // A block that says nothing is on the left.
  isActive: (e) =>
    value === "left"
      ? !["center", "right", "justify"].some((other) => e.isActive({ textAlign: other }))
      : e.isActive({ textAlign: value }),
  run: (e) =>
    value === "left" ? e.chain().focus().unsetTextAlign().run() : e.chain().focus().toggleTextAlign(value).run(),
});

export const alignActions: EditorAction[] = [
  align("left", "Align left", TextAlignStart),
  align("center", "Align center", TextAlignCenter),
  align("right", "Align right", TextAlignEnd),
  align("justify", "Justify", TextAlignJustify),
];

export const historyActions: EditorAction[] = [
  {
    id: "undo",
    label: "Undo",
    icon: Undo2,
    shortcut: "Mod-Z",
    canRun: (e) => e.can().undo(),
    run: (e) => e.chain().focus().undo().run(),
  },
  {
    id: "redo",
    label: "Redo",
    icon: Redo2,
    shortcut: "Mod-Shift-Z",
    canRun: (e) => e.can().redo(),
    run: (e) => e.chain().focus().redo().run(),
  },
];
