import { TableInvoices } from "@/registry/blocks/ui/table-invoices";

export const layout = "padded";

export default function TableInvoicesDemo() {
  return <TableInvoices onCreate={() => {}} />;
}

export const variants = {
  "Nothing yet": () => <TableInvoices totals={{}} onCreate={() => {}} fetcher={async () => ({ rows: [], total: 0 })} />,
  "Server error": () => (
    <TableInvoices
      fetcher={async () => {
        throw new Error("The billing service did not answer.");
      }}
    />
  ),
};

export const props = [
  {
    name: "fetcher",
    type: "(query, { signal }) => Promise<{ rows, total }>",
    description: "One page per search, sort, tab or page change; default a fake API over the fixtures.",
  },
  { name: "refreshKey", type: "number", description: "Change it to fetch again, after a new workspace for example." },
  { name: "totals", type: "Partial<Record<InvoiceStatus, number>>", description: "The amount under each tab." },
  { name: "defaultTab", type: 'InvoiceStatus | ""', default: '""', description: "The status open first." },
  { name: "onCreate", type: "() => void", description: "Shows the New invoice button." },
  { name: "onRowClick", type: "(invoice) => void" },
  { name: "currency / locale", type: "string", default: '"EUR" / "en-US"' },
];
