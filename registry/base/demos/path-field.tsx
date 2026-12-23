import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import { PathField, PathListField } from "@/registry/base/ui/path-field";

const pick = async () => "~/Projects/atlas-web";

export default function PathFieldDemo() {
  const [path, setPath] = React.useState("~/Projects/atlas");
  const [paths, setPaths] = React.useState<string[]>([
    "~/Projects/atlas/docs",
    "~/Notes/meetings",
    "/srv/shared/brand",
  ]);
  return (
    <div className="grid w-full max-w-md gap-6">
      <Field>
        <FieldLabel htmlFor="path-project">Project folder</FieldLabel>
        <PathField id="path-project" label="Project folder" value={path} onValueChange={setPath} onBrowse={pick} />
        <FieldDescription>New files are created here.</FieldDescription>
      </Field>
      <div className="grid gap-2">
        <span className="text-sm leading-none font-medium">Also search in</span>
        <PathListField
          label="Also search in"
          value={paths}
          onValueChange={setPaths}
          placeholder="~/path/to/folder"
          addLabel="Add"
        />
      </div>
    </div>
  );
}

export const variants = {
  "Empty list": () => {
    const [paths, setPaths] = React.useState<string[]>([]);
    return (
      <div className="w-full max-w-md">
        <PathListField label="Watched folders" value={paths} onValueChange={setPaths} placeholder="~/path/to/folder" />
      </div>
    );
  },
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "label", type: "string", description: "Required accessible name." },
  { name: "value / onValueChange", type: "string / (value: string) => void", description: "PathListField: string[]." },
  {
    name: "onBrowse",
    type: "() => Promise<string | undefined>",
    description: "Shows the Browse button; resolves to the picked path.",
  },
  { name: "browseLabel", type: "string", default: '"Browse…"' },
];
