import "@/registry/editor/ui/rich-text-editor/editor.css";

import * as React from "react";

import { EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import {
  EditorBlockTypeMenu,
  EditorToolbar,
  EditorToolbarActions,
  EditorToolbarSeparator,
} from "@/registry/editor/ui/editor-toolbar";
import { alignActions, historyActions, markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorCharacterCount,
  RichTextEditorContent,
  RichTextEditorFooter,
  type RichTextValue,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const RELEASE_NOTE = `<h2>Atlas 4.2</h2>
<p>Drafts now <strong>work offline</strong>, search answers before you finish typing, and <a href="https://example.com/changelog">the changelog</a> has a page of its own.</p>
<h3>What changes for you</h3>
<ul><li><p>A draft written on a train is there when the network comes back</p></li><li><p>Search is <mark>three times faster</mark> on large workspaces</p></li><li><p><code>⌘K</code> opens it from anywhere</p></li></ul>
<h3>To upgrade</h3>
<ol><li><p>Update from Settings, then About</p></li><li><p>Open a draft once while you are online</p></li></ol>
<blockquote><p>We stopped counting milliseconds the day nobody asked about them.</p></blockquote>`;

function FullToolbar() {
  return (
    <EditorToolbar>
      <EditorToolbarActions actions={historyActions} />
      <EditorToolbarSeparator />
      <EditorBlockTypeMenu />
      <EditorToolbarSeparator />
      <EditorToolbarActions actions={markActions} />
      <EditorLinkPopover />
      <EditorToolbarSeparator />
      <EditorToolbarActions exclusive aria-label="Alignment" actions={alignActions.slice(0, 3)} />
    </EditorToolbar>
  );
}

export default function RichTextEditorDemo() {
  return (
    <RichTextEditor defaultValue={RELEASE_NOTE} placeholder="Write the release note…" className="mx-auto max-w-3xl">
      <FullToolbar />
      <RichTextEditorContent className="min-h-56" />
      <RichTextEditorFooter>
        <span className="truncate">Markdown works as you type</span>
        <RichTextEditorCharacterCount mode="both" />
      </RichTextEditorFooter>
    </RichTextEditor>
  );
}

function MarkdownControlled() {
  const [value, setValue] = React.useState<RichTextValue>("## Notes\n\n- **Bold** and *italic*\n- `inline code`\n");
  return (
    <div className="mx-auto grid max-w-3xl gap-3 md:grid-cols-2">
      <RichTextEditor format="markdown" value={value} onValueChange={setValue}>
        <EditorToolbar>
          <EditorToolbarActions actions={markActions.slice(0, 4)} />
        </EditorToolbar>
        <RichTextEditorContent />
      </RichTextEditor>
      <pre className="overflow-auto rounded-(--card-radius) border border-line bg-surface-sunken p-3 font-mono text-xs whitespace-pre-wrap text-muted-foreground">
        {String(value)}
      </pre>
    </div>
  );
}

export const variants = {
  "Markdown, controlled": MarkdownControlled,
  "Character limit": () => (
    <RichTextEditor limit={140} placeholder="What's new? (140 characters)" className="mx-auto max-w-xl">
      <RichTextEditorContent className="min-h-20" />
      <RichTextEditorFooter className="justify-end">
        <RichTextEditorCharacterCount />
      </RichTextEditorFooter>
    </RichTextEditor>
  ),
  Ghost: () => (
    <RichTextEditor
      variant="ghost"
      placeholder="Untitled — start writing"
      defaultValue="<h1>Letter to the new tenants</h1><p>The boiler has a temper. Turn the left valve first, wait for the click, then the right one.</p><p>The neighbours on the second floor will bring you a cake. Accept it.</p>"
      className="mx-auto max-w-2xl"
    >
      <RichTextEditorContent />
    </RichTextEditor>
  ),
  "Read-only": () => (
    <RichTextEditor editable={false} defaultValue={RELEASE_NOTE} className="mx-auto max-w-2xl">
      <RichTextEditorContent />
    </RichTextEditor>
  ),
};

export const props = [
  { name: "value", type: "string | JSONContent", description: "Controlled value, in `format`." },
  { name: "defaultValue", type: "string | JSONContent", description: "Initial value when uncontrolled." },
  {
    name: "onValueChange",
    type: "(value, editor) => void",
    description: "Called on every change with the value in `format`.",
  },
  {
    name: "format",
    type: '"html" | "json" | "markdown"',
    default: '"html"',
    description: "How the value is read and written.",
  },
  {
    name: "extensions",
    type: "AnyExtension[]",
    description: "Added to the kit; one named like a kit extension (codeBlock, link…) replaces it. Read once.",
  },
  { name: "placeholder", type: "string | ({ node }) => string", description: "Shown on the empty line." },
  { name: "limit", type: "number", description: "Maximum number of characters." },
  { name: "editable", type: "boolean", default: "true", description: "False makes it read-only." },
  { name: "variant", type: '"outline" | "ghost"', default: '"outline"', description: "A framed field, or bare prose." },
  {
    name: "starterKit",
    type: "Partial<StarterKitOptions>",
    description: "Options or `false` per StarterKit extension.",
  },
  { name: "editorOptions", type: "UseEditorOptions", description: "Any other TipTap option, read once at mount." },
];
