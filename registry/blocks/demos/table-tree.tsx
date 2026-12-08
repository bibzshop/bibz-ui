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
    default: "the departments",
    description: "Rows open at mount.",
  },
  { name: "onExport", type: "() => void" },
];
