/**
 * Editor task list — checklists with nested items; `[ ] ` or `[x] ` at the
 * start of a line starts one. `taskListExtensions({ nested })` gives the
 * extensions; `taskListActions` toggles a list (toolbar, slash menu). Items stay
 * checkable when the editor is read-only only if `onReadOnlyChecked` allows it.
 *
 *   <RichTextEditor extensions={[...taskListExtensions()]}>
 */
import { TaskItem, type TaskItemOptions, TaskList } from "@tiptap/extension-list";

import { ListTodo } from "@/registry/core/lib/icons";
import { type EditorAction, hasExtension } from "@/registry/editor/ui/rich-text-editor/actions";

export interface TaskListExtensionsOptions {
  /** Tasks inside tasks. Default true. */
  nested?: boolean;
  /** Allow checking in a read-only editor (return true to accept). */
  onReadOnlyChecked?: TaskItemOptions["onReadOnlyChecked"];
}

function taskListExtensions({ nested = true, onReadOnlyChecked }: TaskListExtensionsOptions = {}) {
  return [
    TaskList.configure({ HTMLAttributes: { class: "bibz-task-list" } }),
    TaskItem.configure({ nested, onReadOnlyChecked, HTMLAttributes: { class: "bibz-task-item" } }),
  ];
}

export const taskListActions: EditorAction[] = [
  {
    id: "taskList",
    label: "To-do list",
    description: "Track tasks with checkboxes",
    icon: ListTodo,
    shortcut: "Mod-Shift-9",
    markdown: "[]",
    keywords: ["todo", "task", "checkbox", "check"],
    group: "Basic blocks",
    isAvailable: (e) => hasExtension(e, "taskList"),
    isActive: (e) => e.isActive("taskList"),
    run: (e) => e.chain().focus().toggleTaskList().run(),
  },
];

export { taskListExtensions };
