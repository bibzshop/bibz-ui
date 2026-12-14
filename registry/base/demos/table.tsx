import { Badge } from "@/registry/base/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/base/ui/table";

const invoices = [
  { id: "INV-2041", customer: "Northwind Traders", status: "Paid", method: "Credit card", amount: 2450 },
  { id: "INV-2042", customer: "Globex Logistics", status: "Pending", method: "PayPal", amount: 1180.5 },
  { id: "INV-2043", customer: "Initech Labs", status: "Overdue", method: "Bank transfer", amount: 3920 },
  { id: "INV-2044", customer: "Umbra Studio", status: "Paid", method: "Credit card", amount: 640.25 },
  { id: "INV-2045", customer: "Hooli Cloud", status: "Pending", method: "Bank transfer", amount: 5210 },
];

const STATUS_VARIANT = { Paid: "success", Pending: "warning", Overdue: "destructive" } as const;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const total = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

export default function TableDemo() {
  return (
    <div className="w-full max-w-2xl">
      <Table className="min-w-[34rem]">
        <TableCaption>Invoices issued in the last 30 days.</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Method</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice, index) => (
            <TableRow key={invoice.id} data-state={index === 2 ? "selected" : undefined}>
              <TableCell className="font-medium">{invoice.id}</TableCell>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell>
                <Badge variant={STATUS_VARIANT[invoice.status as keyof typeof STATUS_VARIANT]}>{invoice.status}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{invoice.method}</TableCell>
              <TableCell numeric>{money.format(invoice.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={4}>Total</TableCell>
            <TableCell numeric>{money.format(total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

export const variants = {
  "Sticky header": () => (
    <div className="w-full max-w-md rounded-(--card-radius) border border-line">
      <Table containerClassName="max-h-64" className="min-w-[24rem]">
        <TableHeader sticky>
          <TableRow className="hover:bg-transparent">
            <TableHead>Region</TableHead>
            <TableHead numeric>Requests</TableHead>
            <TableHead numeric>p95 (ms)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[
            ["us-east-1", 1284092, 182],
            ["us-west-2", 902311, 204],
            ["eu-west-1", 744120, 171],
            ["eu-central-1", 512883, 168],
            ["ap-south-1", 331904, 243],
            ["ap-northeast-1", 298117, 219],
            ["sa-east-1", 120455, 281],
            ["af-south-1", 48210, 312],
          ].map(([region, requests, p95]) => (
            <TableRow key={region}>
              <TableCell className="font-medium">{region}</TableCell>
              <TableCell numeric>{Number(requests).toLocaleString("en-US")}</TableCell>
              <TableCell numeric>{p95}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};

export const props = [
  {
    name: "numeric",
    type: "boolean",
    default: "false",
    description: "On TableHead and TableCell: right-align with tabular figures.",
  },
  {
    name: "sticky",
    type: "boolean",
    default: "false",
    description: "On TableHeader: pin to the top of the scroll container.",
  },
  {
    name: "containerClassName",
    type: "string",
    default: "-",
    description: "On Table: classes for the scroll wrapper (for example a max height).",
  },
];
