import * as React from "react";

import {
  Editable,
  EditableCancel,
  EditableControls,
  EditableInput,
  EditablePreview,
  EditableSubmit,
  EditableTrigger,
} from "@/registry/base/ui/editable";
import { Textarea } from "@/registry/base/ui/textarea";

export default function EditableDemo() {
  const [title, setTitle] = React.useState("Quarterly roadmap");
  return (
    <div className="grid w-full max-w-72 gap-2">
      <span className="text-sm leading-none font-medium">Document title</span>
      <Editable label="Title" value={title} onValueChange={setTitle} />
      <p className="text-sm text-muted-foreground">Click or press Enter to rename. Escape cancels.</p>
    </div>
  );
}

export const variants = {
  "With buttons": () => (
    <div className="w-full max-w-80">
      <Editable label="Project name" defaultValue="Bibz UI" submitOnBlur={false}>
        <EditablePreview />
        <EditableInput />
        <EditableTrigger />
        <EditableControls>
          <EditableSubmit />
          <EditableCancel />
        </EditableControls>
      </Editable>
    </div>
  ),
  Multiline: () => (
    <div className="w-full max-w-80">
      <Editable label="Description" defaultValue="Press Mod+Enter to save, Escape to cancel." className="items-start">
        <EditablePreview className="h-auto min-h-9 py-2 whitespace-normal" />
        <EditableInput asChild>
          <Textarea rows={3} />
        </EditableInput>
      </Editable>
    </div>
  ),
  Heading: () => (
    <Editable label="Page title" defaultValue="Untitled page">
      <EditablePreview className="h-auto px-1 text-2xl font-semibold md:text-2xl" />
      <EditableInput className="h-auto px-1 py-0.5 text-2xl font-semibold md:text-2xl" />
    </Editable>
  ),
  Empty: () => (
    <div className="w-full max-w-72">
      <Editable label="Nickname" placeholder="Add a nickname" />
    </div>
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "string", description: "onValueChange runs on confirm." },
  { name: "editing / defaultEditing / onEditingChange", type: "boolean", default: "false" },
  { name: "submitOnBlur", type: "boolean", default: "true", description: "false: leaving the field cancels." },
  { name: "onCancel", type: "() => void" },
  { name: "placeholder", type: "string", default: '"Click to edit"' },
  { name: "label", type: "string", description: "Accessible name of the preview and the field." },
  { name: "asChild", type: "boolean", description: "On EditablePreview and EditableInput (e.g. a Textarea)." },
];
