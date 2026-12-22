import { TableRich } from "@/registry/blocks/ui/table-rich";

export const layout = "padded";

export default function TableRichDemo() {
  return <TableRich />;
}

export const variants = {
  Empty: () => <TableRich campaigns={[]} />,
  Loading: () => <TableRich campaigns={[]} loading />,
};

export const props = [
  { name: "campaigns", type: "Campaign[]", description: "The rows; default the fixtures at the top of the file." },
  { name: "views", type: "DataTableView[]", description: "Saved views (controlled); default three examples." },
  { name: "onViewsChange", type: "(views) => void", description: "Persist the views the user saves or deletes." },
  { name: "onStatusChange", type: "(ids, status) => void", description: "Bulk pause / resume." },
  { name: "onArchive", type: "(ids) => Promise<void>", description: "Bulk archive; the rows leave the table." },
  { name: "onExport", type: "(ids) => void" },
  { name: "onCreate", type: "() => void", description: "The New campaign button." },
  { name: "loading", type: "boolean", default: "false", description: "Skeleton rows while the first rows load." },
  { name: "locale", type: "string", default: '"en-US"' },
];
