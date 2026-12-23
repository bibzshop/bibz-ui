import "@/registry/editor/ui/rich-text-editor/editor.css";

import { codeBlockExtension } from "@/registry/editor/ui/editor-code-block";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const SNIPPET = `<p>A block starts with <code>\`\`\`ts</code> and a space. Its header names the language, and copies the lot.</p>
<pre><code class="language-typescript">interface Tide {
  at: Date;
  height: number;
}

// The next high water after a given moment.
export function nextHigh(tides: Tide[], from = new Date()) {
  const ahead = tides.filter((t) =&gt; t.at &gt; from);
  return ahead.find((t, i) =&gt; t.height &gt; (ahead[i + 1]?.height ?? 0));
}</code></pre>
<pre><code class="language-css">.card { border-radius: var(--card-radius); padding: 1rem; }</code></pre>`;

export default function EditorCodeBlockDemo() {
  return (
    <RichTextEditor defaultValue={SNIPPET} extensions={[codeBlockExtension()]} className="mx-auto max-w-2xl">
      <RichTextEditorContent className="min-h-80" />
    </RichTextEditor>
  );
}

export const props = [
  {
    name: "languages",
    type: "Record<string, LanguageFn>",
    default: "lowlight common",
    description: "Grammars to register (highlight.js language functions).",
  },
  { name: "defaultLanguage", type: "string", default: '"plaintext"', description: "Language of a new block." },
];
