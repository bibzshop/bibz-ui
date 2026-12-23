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
import { Field, FieldDescription, FieldTitle } from "@/registry/base/ui/field";
import { Textarea } from "@/registry/base/ui/textarea";

export default function EditableDemo() {
  const [title, setTitle] = React.useState("Quarterly roadmap");
  return (
    <Field className="w-full max-w-72 gap-1">
      <FieldTitle>Document title</FieldTitle>
      {/* Its text stands under its name; the frame only shows on hover, in the margin. */}
      <Editable label="Title" value={title} onValueChange={setTitle} className="-mx-[13px]" />
      <FieldDescription>Click or press Enter to rename, Escape to give up.</FieldDescription>
    </Field>
  );
}

export const variants = {
  "With buttons": () => (
    <div className="w-full max-w-80">
      <Editable label="Project name" defaultValue="Lisbon spring collection" submitOnBlur={false}>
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
      <Editable
        label="Description"
        defaultValue="Hand-thrown bowls, fired twice, in the green of the river. Mod+Enter saves."
        className="items-start"
      >
        <EditablePreview className="h-auto min-h-9 py-[7px] *:overflow-visible *:whitespace-normal" />
        <EditableInput asChild>
          <Textarea rows={3} />
        </EditableInput>
      </Editable>
    </div>
  ),
  Heading: () => (
    <Editable label="Page title" defaultValue="Notes from the kiln">
      <EditablePreview className="h-auto type-display px-2 text-2xl md:text-2xl" />
      <EditableInput className="h-auto type-display px-2 py-0.5 text-2xl md:text-2xl" />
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
