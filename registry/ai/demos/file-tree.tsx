import { useState } from "react";

import { GitStatusMark, type GitStatus } from "@/registry/ai/ui/file-tree/file-icons";
import { buildFileTree, FileTree } from "@/registry/ai/ui/file-tree/file-tree";

const START = [
  "src/app.tsx",
  "src/main.tsx",
  "src/lib/date.ts",
  "src/lib/money.ts",
  "src/routes/invoices.tsx",
  "src/styles/app.css",
  "public/logo.svg",
  "scripts/release.sh",
  ".env.example",
  "package.json",
  "pnpm-lock.yaml",
  "README.md",
];

const GIT: Record<string, GitStatus> = {
  "src/lib/money.ts": "A",
  "src/routes/invoices.tsx": "M",
  "README.md": "M",
  "scripts/release.sh": "?",
};

const rename = (path: string, name: string) => {
  const cut = path.lastIndexOf("/");
  return cut < 0 ? name : `${path.slice(0, cut)}/${name}`;
};
const baseName = (path: string) => path.split("/").pop() ?? path;

export default function FileTreeDemo() {
  const [paths, setPaths] = useState(START);
  const [git, setGit] = useState(GIT);
  const [opened, setOpened] = useState<string | null>(null);
  const moveKey = (from: string, to: string) => {
    setPaths((list) => list.map((p) => (p === from ? to : p.startsWith(`${from}/`) ? to + p.slice(from.length) : p)));
    setGit((g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k === from ? to : k, v])));
  };
  return (
    <div className="flex w-80 flex-col gap-2">
      <FileTree
        files={buildFileTree(paths)}
        git={git}
        defaultExpanded={["src", "src/lib"]}
        onOpen={setOpened}
        onRename={(path, name) => moveKey(path, rename(path, name))}
        onDelete={(path) => setPaths((list) => list.filter((p) => p !== path && !p.startsWith(`${path}/`)))}
        onCreateFile={(dir, name) => setPaths((list) => [...list, dir ? `${dir}/${name}` : name])}
        onCreateFolder={(dir, name) => setPaths((list) => [...list, `${dir ? `${dir}/` : ""}${name}/`])}
        onMove={(path, toDir) => moveKey(path, toDir ? `${toDir}/${baseName(path)}` : baseName(path))}
        onCopyPath={(path) => void navigator.clipboard?.writeText(path)}
        className="rounded-(--card-radius) border border-line p-1"
      />
      <p className="text-muted-foreground text-xs">
        {opened ? `Opened ${opened}` : "Double-click a file, right-click a row, F2 to rename, drag onto a folder."}
      </p>
    </div>
  );
}

export const variants = {
  "Read only": () => (
    <FileTree
      files={buildFileTree(START)}
      defaultExpanded={["src", "src/lib", "src/routes"]}
      guides={false}
      className="w-72"
    />
  ),
  "Git marks": () => (
    <div className="flex gap-1.5">
      {(["M", "A", "D", "R", "U", "?"] as const).map((status) => (
        <GitStatusMark key={status} status={status} />
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "files",
    type: "FileTreeNode[]",
    description: "{ path, name?, kind?, children? }; `buildFileTree(paths)` nests flat paths.",
  },
  {
    name: "git",
    type: "Record<path, GitStatus>",
    description: "M A D R C U ?; folders show a dot when something inside changed.",
  },
  { name: "onOpen", type: "(path) => void", description: "Enter or double click on a file." },
  { name: "onRename", type: "(path, name) => void", description: "Inline rename (menu or F2)." },
  { name: "onDelete", type: "(path) => void", description: "Menu or Delete key." },
  {
    name: "onCreateFile / onCreateFolder",
    type: "(dir, name) => void",
    description: "Inline name field in the folder.",
  },
  {
    name: "onMove",
    type: "(path, toDir) => void",
    description: "Drag a row onto a folder; the empty space is the root.",
  },
  { name: "menuItems", type: "(node) => ReactNode", description: "More context-menu items." },
  { name: "expanded / defaultExpanded / onExpandedChange", type: "string[]" },
  { name: "labels", type: "Partial<FileTreeLabels>" },
];
