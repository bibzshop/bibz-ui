import { TableTree } from "@/registry/blocks/ui/table-tree";

export const layout = "padded";

export default function TableTreeDemo() {
  return <TableTree />;
}

export const variants = {
  "All open": () => <TableTree defaultExpanded />,
};

export const props = [
  { name: "lines", type: "BudgetLine[]", description: "The tree: each line's `children` are its sub-rows." },
  {
    name: "defaultExpanded",
    type: "true | Record<string, boolean>",
    default: "the departments and the first team",
    description: "Rows open at mount.",
  },
  {
    name: "onExport",
    type: "(ids?: string[]) => void",
    description: "The Export button; with a selection, its line ids.",
  },
  { name: "loading", type: "boolean", default: "false", description: "Skeleton rows while the first lines load." },
  { name: "locale", type: "string", default: '"en-US"' },
];
