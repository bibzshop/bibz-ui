import "@/registry/editor/ui/rich-text-editor/editor.css";

import { LAKE } from "@/registry/base/demos/shared/photos";
import { EditorMediaPopover, mediaExtensions } from "@/registry/editor/ui/editor-media";
import { EditorToolbar } from "@/registry/editor/ui/editor-toolbar";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

export default function EditorMediaDemo() {
  return (
    <RichTextEditor
      defaultValue={`<p>The lake at six, before the first ferry.</p><img src="${LAKE}" alt="A lake at sunrise, hills in the haze" width="420"><p>A corner resizes it; the bar above adds another, or a video.</p>`}
      extensions={mediaExtensions()}
      className="mx-auto max-w-2xl"
    >
      <EditorToolbar>
        <EditorMediaPopover />
        <EditorMediaPopover kind="embed" />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-72" />
    </RichTextEditor>
  );
}

export const props = [
  { name: "resize", type: "boolean", default: "true", description: "mediaExtensions: resize images by their corners." },
  { name: "allowBase64", type: "boolean", default: "true", description: "mediaExtensions: accept data URLs." },
  {
    name: "kind",
    type: '"image" | "embed"',
    default: '"image"',
    description: "EditorMediaPopover / EditorMediaForm: what to insert.",
  },
  {
    name: "onUpload",
    type: "(file: File) => Promise<string>",
    description: "Stores a file, returns its URL; default: a data URL.",
  },
];
