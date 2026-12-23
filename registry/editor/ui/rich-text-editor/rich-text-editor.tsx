"use client";

import { Highlight } from "@tiptap/extension-highlight";
import { TextAlign } from "@tiptap/extension-text-align";
import { CharacterCount, Placeholder, type PlaceholderOptions, Selection } from "@tiptap/extensions";
/**
 * Rich text editor — the root of the TipTap editor family: it owns the editor,
 * shares it with every part below it, and keeps the value in sync.
 * Parts: RichTextEditor (`value` / `defaultValue` / `onValueChange`, `format`
 * html | json | markdown, `extensions`, `placeholder`, `limit`, `editable`,
 * `variant` outline | ghost), RichTextEditorContent (the prose), RichTextEditorFooter,
 * RichTextEditorCharacterCount. Hooks: useRichTextEditor(), useEditorSelector().
 * Import `editor.css` once: it styles the prose with the active style's roles.
 *
 *   <RichTextEditor defaultValue="<p>Hello</p>" onValueChange={save}>
 *     <EditorToolbar>…</EditorToolbar>
 *     <RichTextEditorContent />
 *   </RichTextEditor>
 */
import { Markdown } from "@tiptap/markdown";
import {
  type AnyExtension,
  type Content,
  type Editor,
  EditorContent,
  type EditorStateSnapshot,
  type FocusPosition,
  type JSONContent,
  type UseEditorOptions,
  useEditor,
  useEditorState,
} from "@tiptap/react";
import { StarterKit, type StarterKitOptions } from "@tiptap/starter-kit";
import * as React from "react";
import { fieldBlockRadius, fieldSurface } from "@/registry/base/lib/field-styles";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";

export type RichTextFormat = "html" | "json" | "markdown";
export type RichTextValue = string | JSONContent;

interface RichTextEditorContextValue {
  editor: Editor | null;
  format: RichTextFormat;
  variant: "outline" | "ghost";
  limit?: number;
}

const RichTextEditorContext = React.createContext<RichTextEditorContextValue | null>(null);

function useRichTextEditorContext(): RichTextEditorContextValue {
  const ctx = React.useContext(RichTextEditorContext);
  if (!ctx) throw new Error("Rich text editor parts must be used inside <RichTextEditor>");
  return ctx;
}

/** The editor of the nearest `RichTextEditor` (null until it mounts). */
function useRichTextEditor(): Editor | null {
  return useRichTextEditorContext().editor;
}

/** Re-renders when the selected slice of the editor state changes; `fallback` before the editor exists. */
function useEditorSelector<T>(selector: (editor: Editor) => T, fallback: T): T {
  const editor = useRichTextEditor();
  const picked = useEditorState({
    editor,
    selector: (snap: EditorStateSnapshot<Editor | null>) => (snap.editor ? { value: selector(snap.editor) } : null),
  });
  // TipTap's snapshot only learns of a new editor at its first transaction: read it directly until then.
  if (picked) return picked.value;
  return editor ? selector(editor) : fallback;
}

const STARTER_KIT_KEYS = [
  "blockquote",
  "bold",
  "bulletList",
  "code",
  "codeBlock",
  "dropcursor",
  "hardBreak",
  "heading",
  "undoRedo",
  "horizontalRule",
  "italic",
  "listItem",
  "listKeymap",
  "link",
  "orderedList",
  "paragraph",
  "strike",
  "underline",
  "trailingNode",
] as const;

export interface RichTextKitOptions {
  /** Extra extensions; one with the name of a kit extension (`codeBlock`, `link`…) replaces it. */
  extensions?: AnyExtension[];
  starterKit?: Partial<StarterKitOptions>;
  /** A string, or a function of the empty node (`({ node }) => …`) for a placeholder per block type. */
  placeholder?: PlaceholderOptions["placeholder"];
  /** Maximum number of characters. */
  limit?: number;
}

/** The base kit: StarterKit, placeholder, character count, highlight, alignment, markdown, then `extensions`. */
function richTextKit({ extensions = [], starterKit, placeholder, limit }: RichTextKitOptions = {}): AnyExtension[] {
  const names = new Set(extensions.map((e) => e.name));
  const kit: Record<string, unknown> = {
    link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
    heading: { levels: [1, 2, 3] },
    dropcursor: { color: "var(--primary)", width: 2, class: "bibz-dropcursor" },
    ...starterKit,
  };
  for (const key of STARTER_KIT_KEYS) if (names.has(key)) kit[key] = false;
  const base: AnyExtension[] = [
    StarterKit.configure(kit as Partial<StarterKitOptions>),
    Placeholder.configure({ placeholder: placeholder ?? "", showOnlyCurrent: true, includeChildren: false }),
    CharacterCount.configure({ limit }),
    // Keeps the selected words marked while the focus is in a menu or the link field.
    Selection.configure({ className: "bibz-selection" }),
    Highlight.configure({ multicolor: false }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Markdown,
  ];
  return [...base.filter((e) => !names.has(e.name)), ...extensions];
}

function readValue(editor: Editor, format: RichTextFormat): RichTextValue {
  if (format === "json") return editor.getJSON();
  if (format === "markdown") return editor.getMarkdown();
  return editor.isEmpty ? "" : editor.getHTML();
}

const sameValue = (a: RichTextValue | undefined, b: RichTextValue | undefined) =>
  typeof a === "string" || typeof b === "string" ? a === b : JSON.stringify(a) === JSON.stringify(b);

export interface RichTextEditorProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange">,
    RichTextKitOptions {
  /** Controlled value, in `format`. */
  value?: RichTextValue;
  defaultValue?: RichTextValue;
  onValueChange?: (value: RichTextValue, editor: Editor) => void;
  /** How `value` is read and written. Default `html`. */
  format?: RichTextFormat;
  editable?: boolean;
  autofocus?: FocusPosition;
  /** `outline`: a field with a border. `ghost`: no frame (documents, block editors). */
  variant?: "outline" | "ghost";
  /** Any other TipTap option (`editorProps`, `onCreate`, `immediatelyRender`…). Read once, at mount. */
  editorOptions?: UseEditorOptions;
  asChild?: boolean;
}

function RichTextEditor({
  value,
  defaultValue,
  onValueChange,
  format = "html",
  extensions,
  starterKit,
  placeholder,
  limit,
  editable = true,
  autofocus = false,
  variant = "outline",
  editorOptions,
  asChild,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  ...props
}: RichTextEditorProps) {
  // The name goes on the text field itself, not on the frame around it.
  const name: Record<string, string> = ariaLabelledby
    ? { "aria-labelledby": ariaLabelledby }
    : { "aria-label": ariaLabel ?? (typeof placeholder === "string" && placeholder ? placeholder : "Text editor") };
  if (ariaDescribedby) name["aria-describedby"] = ariaDescribedby;
  const emitted = React.useRef<RichTextValue | undefined>(value);
  const onChange = React.useRef(onValueChange);
  onChange.current = onValueChange;
  // Extensions are read once, at mount, like every TipTap option.
  // biome-ignore lint/correctness/useExhaustiveDependencies: read once
  const kit = React.useMemo(() => richTextKit({ extensions, starterKit, placeholder, limit }), []);

  const editor = useEditor({
    immediatelyRender: false,
    ...editorOptions,
    extensions: kit,
    content: (value ?? defaultValue ?? "") as Content,
    contentType: format === "markdown" ? "markdown" : undefined,
    editable,
    autofocus,
    editorProps: {
      ...editorOptions?.editorProps,
      attributes: {
        class: "bibz-prose",
        "data-slot": "rich-text-editor-prose",
        ...name,
        "aria-multiline": "true",
        ...(editorOptions?.editorProps?.attributes as Record<string, string> | undefined),
      },
    },
    onUpdate: (props) => {
      editorOptions?.onUpdate?.(props);
      const next = readValue(props.editor, format);
      emitted.current = next;
      onChange.current?.(next, props.editor);
    },
  });

  React.useEffect(() => {
    if (!editor || value === undefined || sameValue(value, emitted.current)) return;
    if (sameValue(value, readValue(editor, format))) return;
    emitted.current = value;
    editor.commands.setContent(value as Content, {
      emitUpdate: false,
      contentType: format === "markdown" ? "markdown" : undefined,
    });
  }, [editor, value, format]);

  React.useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable);
    // Read-only text is a document, not a field.
    const el = editor?.isInitialized ? editor.view.dom : null;
    if (!el) return;
    el.setAttribute("role", editable ? "textbox" : "document");
    if (editable) el.setAttribute("aria-multiline", "true");
    else el.removeAttribute("aria-multiline");
  }, [editor, editable]);

  const ctx = React.useMemo(() => ({ editor, format, variant, limit }), [editor, format, variant, limit]);
  const Comp = asChild ? Slot : "div";
  return (
    <RichTextEditorContext.Provider value={ctx}>
      <Comp
        data-slot="rich-text-editor"
        data-variant={variant}
        data-editable={editable || undefined}
        className={cn(
          "relative flex min-w-0 flex-col text-foreground",
          variant === "outline" &&
            // The frame answers the text field, not a button of its toolbar.
            cn(
              fieldSurface,
              fieldBlockRadius,
              "has-[.ProseMirror-focused]:border-ring has-[.ProseMirror-focused]:ring-[3px] has-[.ProseMirror-focused]:ring-ring/50 not-data-editable:hover:border-input",
            ),
          className,
        )}
        {...props}
      >
        {children}
      </Comp>
    </RichTextEditorContext.Provider>
  );
}

function RichTextEditorContent({ className, ...props }: Omit<React.ComponentProps<"div">, "ref" | "children">) {
  const { editor, variant } = useRichTextEditorContext();
  return (
    <EditorContent
      editor={editor}
      data-slot="rich-text-editor-content"
      className={cn(
        "min-h-24 flex-1 cursor-text py-3 [&_.bibz-prose]:min-h-[inherit] [&_.bibz-prose]:outline-none",
        variant === "outline" ? "px-4 text-base md:text-sm" : "px-0 text-base",
        className,
      )}
      {...props}
    />
  );
}

function RichTextEditorFooter({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = useRichTextEditorContext();
  return (
    <div
      data-slot="rich-text-editor-footer"
      className={cn(
        "flex min-h-10 items-center justify-between gap-3 py-2 text-xs text-muted-foreground",
        variant === "outline" ? "border-t border-line-subtle px-4" : "px-0",
        className,
      )}
      {...props}
    />
  );
}

export interface RichTextEditorCharacterCountProps extends React.ComponentProps<"span"> {
  /** What to count. Default `characters`. */
  mode?: "characters" | "words" | "both";
}

function RichTextEditorCharacterCount({ mode = "characters", className, ...props }: RichTextEditorCharacterCountProps) {
  const { limit } = useRichTextEditorContext();
  const { characters, words } = useEditorSelector(
    (e) => ({
      characters: e.storage.characterCount.characters(),
      words: e.storage.characterCount.words(),
    }),
    { characters: 0, words: 0 },
  );
  const over = limit !== undefined && characters >= limit;
  const chars = limit !== undefined ? `${characters} / ${limit}` : `${characters} characters`;
  const text = mode === "words" ? `${words} words` : mode === "both" ? `${words} words · ${chars}` : chars;
  return (
    <span
      data-slot="rich-text-editor-character-count"
      data-over={over || undefined}
      aria-live="polite"
      className={cn(
        "shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums data-over:text-destructive",
        className,
      )}
      {...props}
    >
      {text}
    </span>
  );
}

export {
  RichTextEditor,
  RichTextEditorCharacterCount,
  RichTextEditorContent,
  RichTextEditorContext,
  RichTextEditorFooter,
  readValue as readRichTextValue,
  richTextKit,
  useEditorSelector,
  useRichTextEditor,
  useRichTextEditorContext,
};
