import "@/registry/editor/ui/rich-text-editor/editor.css";

import { codeBlockExtension } from "@/registry/editor/ui/editor-code-block";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const SNIPPET = `<p>Type <code>\`\`\`ts</code> and a space to start a block. Pick the language in its header.</p>
<pre><code class="language-typescript">interface User {
  id: string;
  name: string;
}

// Greets every user, newest first.
export async function greet(users: User[], limit = 3) {
  const names = users.slice(-limit).map((u) =&gt; u.name);
  return \`Hello \${names.join(", ")}!\`;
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
