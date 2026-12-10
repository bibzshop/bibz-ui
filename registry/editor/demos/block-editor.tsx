import "@/registry/editor/ui/rich-text-editor/editor.css";

import { BlockEditor } from "@/registry/editor/ui/block-editor";
import type { MentionUser } from "@/registry/editor/ui/editor-mention";

export const layout = "padded";

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ada Lovelace", hint: "Engineering" },
  { id: "u2", name: "Grace Hopper", hint: "Compilers" },
  { id: "u3", name: "Alan Turing", hint: "Research" },
];

const DOC = `<h1>Q3 planning</h1>
<p>Owner: <span data-type="mention" data-id="u1" data-label="Ada Lovelace"></span>. Press <code>/</code> for blocks, select text to format, hover a block to drag it.</p>
<div data-callout="tip"><p>Everything here is a block: try turning this callout into a heading from its grip menu.</p></div>
<h2>Goals</h2>
<ul data-type="taskList">
<li data-type="taskItem" data-checked="true"><p>Ship offline drafts</p></li>
<li data-type="taskItem" data-checked="false"><p>Halve search latency</p></li>
</ul>
<h2>Budget</h2>
<table><tbody>
<tr><th><p>Team</p></th><th><p>Q2</p></th><th><p>Q3</p></th></tr>
<tr><td><p>Platform</p></td><td><p>120k</p></td><td><p>140k</p></td></tr>
<tr><td><p>Growth</p></td><td><p>80k</p></td><td><p>95k</p></td></tr>
</tbody></table>
<pre><code class="language-sql">select team, sum(cost) from budget group by team;</code></pre>`;

export default function BlockEditorDemo() {
  return <BlockEditor defaultValue={DOC} users={TEAM} className="mx-auto max-w-3xl" />;
}

export const variants = {
  Empty: () => <BlockEditor users={TEAM} className="mx-auto max-w-3xl" />,
  "Without drag handle": () => (
    <BlockEditor
      defaultValue={DOC}
      users={TEAM}
      dragHandle={false}
      contentClassName="pl-0"
      className="mx-auto max-w-3xl"
    />
  ),
};

export const props = [
  { name: "users", type: "MentionUser[]", description: "People offered by `@`." },
  { name: "actions", type: "EditorAction[]", default: "blockEditorActions", description: "The slash menu." },
  { name: "dragHandle", type: "boolean", default: "true", description: "Grip, block menu and + beside each block." },
  { name: "bubbleMenu", type: "boolean", default: "true", description: "Formatting bar on selections." },
  {
    name: "contentClassName",
    type: "string",
    description: "Classes of the prose area (its left padding holds the grip).",
  },
  {
    name: "…",
    type: "RichTextEditorProps",
    description: "value, defaultValue, onValueChange, format, extensions, placeholder, editable…",
  },
];
