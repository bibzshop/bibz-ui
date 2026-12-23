import * as React from "react";

import { Tree, TreeItem, type TreeNode } from "@/registry/base/ui/tree";
import { FileCodeIcon, FileTextIcon, ImageIcon, SettingsIcon } from "@/registry/core/lib/icons";

const FILES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "components",
        label: "components",
        children: [
          { id: "button.tsx", label: "button.tsx" },
          { id: "card.tsx", label: "card.tsx" },
          { id: "tree.tsx", label: "tree.tsx" },
        ],
      },
      {
        id: "lib",
        label: "lib",
        children: [
          { id: "utils.ts", label: "utils.ts" },
          { id: "icons.ts", label: "icons.ts" },
        ],
      },
      { id: "main.tsx", label: "main.tsx" },
    ],
  },
  {
    id: "public",
    label: "public",
    children: [
      { id: "logo.svg", label: "logo.svg" },
      { id: "robots.txt", label: "robots.txt", disabled: true },
    ],
  },
  { id: "package.json", label: "package.json" },
  { id: "readme.md", label: "README.md" },
];

export default function TreeDemo() {
  return (
    <Tree
      aria-label="Files"
      data={FILES}
      defaultIcons
      defaultExpanded={["src", "components"]}
      defaultSelected={["tree.tsx"]}
      className="w-72 rounded-(--card-radius) border bg-card p-1.5 shadow-(--card-shadow) surface-card"
    />
  );
}

const PERMISSIONS: TreeNode[] = [
  {
    id: "projects",
    label: "Projects",
    children: [
      { id: "projects.read", label: "Read" },
      { id: "projects.write", label: "Write" },
      { id: "projects.delete", label: "Delete" },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    children: [
      { id: "billing.invoices", label: "Invoices" },
      {
        id: "billing.cards",
        label: "Payment methods",
        children: [
          { id: "billing.cards.view", label: "View" },
          { id: "billing.cards.edit", label: "Edit" },
        ],
      },
    ],
  },
];

function CheckboxesDemo() {
  const [checked, setChecked] = React.useState<string[]>(["projects.read", "billing.cards.view"]);
  return (
    <div className="flex w-72 flex-col gap-3">
      <Tree
        aria-label="Permissions"
        data={PERMISSIONS}
        selectionMode="none"
        checkboxes
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={["projects", "billing", "billing.cards"]}
      />
      <p className="text-xs text-muted-foreground">{checked.length} permissions granted</p>
    </div>
  );
}

const ROOTS: TreeNode[] = [
  { id: "r1", label: "Photos 2025", hasChildren: true },
  { id: "r2", label: "Contracts", hasChildren: true },
];

const fakeLoad = (node: TreeNode) =>
  new Promise<TreeNode[]>((resolve) =>
    setTimeout(
      () =>
        resolve([
          { id: `${node.id}/1`, label: "Index.pdf" },
          { id: `${node.id}/2`, label: "Archive", hasChildren: true },
        ]),
      800,
    ),
  );

export const variants = {
  "Multiple selection": () => (
    <Tree
      aria-label="Files"
      data={FILES}
      selectionMode="multiple"
      defaultIcons
      defaultExpanded={["src", "lib"]}
      defaultSelected={["utils.ts", "icons.ts"]}
      className="w-72 rounded-(--card-radius) border bg-card p-1.5 shadow-(--card-shadow) surface-card"
    />
  ),
  Checkboxes: CheckboxesDemo,
  "Lazy children": () => (
    <Tree
      aria-label="Remote"
      data={ROOTS}
      loadChildren={fakeLoad}
      defaultIcons
      className="w-72 rounded-(--card-radius) border bg-card p-1.5 shadow-(--card-shadow) surface-card"
    />
  ),
  Composed: () => (
    <Tree
      aria-label="Settings"
      guides={false}
      defaultExpanded={["docs"]}
      className="w-72 rounded-(--card-radius) border bg-card p-1.5 shadow-(--card-shadow) surface-card"
    >
      <TreeItem id="docs" label="Documents" icon={<FileTextIcon />}>
        <TreeItem id="spec" label="Spec.md" icon={<FileCodeIcon />} />
        <TreeItem id="cover" label="Cover.png" icon={<ImageIcon />} />
      </TreeItem>
      <TreeItem id="prefs" label="Preferences" icon={<SettingsIcon />} />
    </Tree>
  ),
};

export const props = [
  { name: "data", type: "TreeNode[]", description: "{ id, label, icon?, children?, hasChildren?, disabled? }" },
  {
    name: "loadChildren",
    type: "(node) => Promise<TreeNode[]>",
    description: "Lazy branches: hasChildren and no children.",
  },
  { name: "selectionMode", type: '"none" | "single" | "multiple"', default: '"single"' },
  { name: "selected / defaultSelected / onSelectedChange", type: "string[] / string[] / (ids) => void" },
  { name: "expanded / defaultExpanded / onExpandedChange", type: "string[] / string[] / (ids) => void" },
  { name: "checkboxes", type: "boolean", default: "false", description: "A tri-state tick box per item." },
  {
    name: "checked / defaultChecked / onCheckedChange",
    type: "string[] / string[] / (ids) => void",
    description: "Checked leaves.",
  },
  { name: "onAction", type: "(id) => void", description: "Enter or double click." },
  { name: "guides", type: "boolean", default: "true", description: "Lines under open branches." },
  { name: "defaultIcons", type: "boolean", default: "false", description: "Folder and file icons." },
  { name: "renderLabel", type: "(node) => ReactNode", description: "Custom label for data nodes." },
];
