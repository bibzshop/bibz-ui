import "@/registry/editor/ui/rich-text-editor/editor.css";

import { Callout } from "@/registry/editor/ui/editor-callout";
import { codeBlockExtension } from "@/registry/editor/ui/editor-code-block";
import { taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import { RichTextViewer } from "@/registry/editor/ui/rich-text-viewer";

export const layout = "padded";

const ARTICLE = `<h2>How we cut build times in half</h2>
<p>We moved the type check out of the bundler and cached <a href="https://example.com">every step</a>.</p>
<div data-callout="success"><p>Median CI time went from <strong>14 min</strong> to <strong>6 min</strong>.</p></div>
<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Remote cache</p></li><li data-type="taskItem" data-checked="false"><p>Split the test shards</p></li></ul>
<pre><code class="language-bash">pnpm turbo run build --cache-dir=.turbo</code></pre>`;

export default function RichTextViewerDemo() {
  return (
    <RichTextViewer
      value={ARTICLE}
      extensions={[Callout, codeBlockExtension(), ...taskListExtensions()]}
      className="mx-auto max-w-2xl"
    />
  );
}

export const variants = {
  Markdown: () => (
    <RichTextViewer
      format="markdown"
      value={"### From markdown\n\nA **bold** claim, a *subtle* aside and `code`.\n\n1. One\n2. Two\n\n> Quoted."}
      className="mx-auto max-w-2xl"
    />
  ),
};

export const props = [
  { name: "value", type: "string | JSONContent", description: "The content, in `format`." },
  { name: "format", type: '"html" | "json" | "markdown"', default: '"html"', description: "How `value` is read." },
  {
    name: "extensions",
    type: "AnyExtension[]",
    description: "The nodes the content needs (e.g. blockEditorExtensions()).",
  },
];
