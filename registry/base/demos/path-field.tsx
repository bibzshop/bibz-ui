import * as React from "react";

import { PathField, PathListField } from "@/registry/base/ui/path-field";

const pick = async () => "/Users/leo/Dev/bibz-ui";

export default function PathFieldDemo() {
  const [path, setPath] = React.useState("~/Dev/project");
  return (
    <div className="grid w-full max-w-md gap-2">
      <span className="text-sm leading-none font-medium">Project folder</span>
      <PathField label="Project folder" value={path} onValueChange={setPath} onBrowse={pick} />
      <p className="text-sm text-muted-foreground">Type a path or browse to pick one.</p>
    </div>
  );
}

export const variants = {
  List: () => {
    const [paths, setPaths] = React.useState<string[]>(["~/Dev/myne", "~/Dev/maestro"]);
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
