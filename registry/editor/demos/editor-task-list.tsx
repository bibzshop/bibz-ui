import "@/registry/editor/ui/rich-text-editor/editor.css";

import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import { EditorToolbar, EditorToolbarActions } from "@/registry/editor/ui/editor-toolbar";
import { blockActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const TODO = `<h3>Launch checklist</h3>
<ul data-type="taskList">
<li data-type="taskItem" data-checked="true"><p>Freeze the scope</p></li>
<li data-type="taskItem" data-checked="false"><p>Write the release note</p>
  <ul data-type="taskList">
  <li data-type="taskItem" data-checked="true"><p>Draft</p></li>
  <li data-type="taskItem" data-checked="false"><p>Review with support</p></li>
  </ul>
</li>
<li data-type="taskItem" data-checked="false"><p>Flip the feature flag</p></li>
</ul>`;

export default function EditorTaskListDemo() {
  return (
    <RichTextEditor defaultValue={TODO} extensions={taskListExtensions()} className="mx-auto max-w-xl">
      <EditorToolbar>
        <EditorToolbarActions actions={[...blockActions.slice(4, 6), ...taskListActions]} />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-48" />
    </RichTextEditor>
  );
}

export const props = [
  {
    name: "nested",
    type: "boolean",
    default: "true",
    description: "taskListExtensions: tasks inside tasks (Tab, Shift+Tab).",
  },
  {
    name: "onReadOnlyChecked",
    type: "(node, checked) => boolean",
    description: "Allow checking in a read-only editor.",
  },
  { name: "taskListActions", type: "EditorAction[]", description: "Toggle a to-do list (toolbar, slash menu)." },
];
