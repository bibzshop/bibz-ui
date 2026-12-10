import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorMediaPopover, mediaExtensions } from "@/registry/editor/ui/editor-media";
import { EditorToolbar } from "@/registry/editor/ui/editor-toolbar";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

/** A fixture image, inline so the demo makes no network call. */
const SKETCH = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320" viewBox="0 0 640 320"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8a8f98" stop-opacity=".35"/><stop offset="1" stop-color="#8a8f98" stop-opacity=".08"/></linearGradient></defs><rect width="640" height="320" fill="url(#g)"/><circle cx="500" cy="96" r="40" fill="#8a8f98" fill-opacity=".45"/><path d="M0 300 L180 150 L300 250 L420 170 L640 300 Z" fill="#8a8f98" fill-opacity=".5"/></svg>`,
)}`;

export default function EditorMediaDemo() {
  return (
    <RichTextEditor
      defaultValue={`<p>Hover the image and drag a bottom corner to resize it. Add an image or an embed from the toolbar.</p><img src="${SKETCH}" alt="Mountains sketch" width="420">`}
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
