import "@/registry/editor/ui/rich-text-editor/editor.css";

import { BlockEditor } from "@/registry/editor/ui/block-editor";
import type { MentionUser } from "@/registry/editor/ui/editor-mention";

export const layout = "padded";

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ines Moreau", hint: "Field lead" },
  { id: "u2", name: "Tomas Reyes", hint: "Hydrology" },
  { id: "u3", name: "Priya Nair", hint: "Data" },
  { id: "u4", name: "Jonas Lind", hint: "Logistics" },
];

const DOC = `<h1>Glacier survey, week 12</h1>
<p>Two days of clear weather let us close the upper transect. <span data-type="mention" data-id="u2" data-label="Tomas Reyes"></span> has the new stakes; raw logs are in <code>survey/w12</code>.</p>
<div data-callout="warning"><p><strong>The north ridge is closed</strong> until the snow bridge at stake 14 has been probed.</p></div>
<h2>Before Friday</h2>
<ul data-type="taskList">
<li data-type="taskItem" data-checked="true"><p>Recover the two loggers on the lower field</p></li>
<li data-type="taskItem" data-checked="false"><p>Redrill stakes 9 to 12</p></li>
<li data-type="taskItem" data-checked="false"><p>Send the melt curve to <span data-type="mention" data-id="u3" data-label="Priya Nair"></span></p></li>
</ul>
<h2>Melt since the last visit</h2>
<table><tbody>
<tr><th><p>Stake</p></th><th><p>Altitude</p></th><th><p>Melt</p></th></tr>
<tr><td><p>S-04</p></td><td><p>2,410 m</p></td><td><p>38 cm</p></td></tr>
<tr><td><p>S-09</p></td><td><p>2,655 m</p></td><td><p>21 cm</p></td></tr>
<tr><td><p>S-14</p></td><td><p>2,890 m</p></td><td><p>9 cm</p></td></tr>
</tbody></table>
<blockquote><p>The ice is not leaving at the tongue any more, it is leaving everywhere at once.</p></blockquote>
<pre><code class="language-sql">select stake, sum(melt_cm) as melt
from readings
where week = 12
group by stake;</code></pre>`;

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
