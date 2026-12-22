import { useState } from "react";

import { DiffFileList } from "@/registry/ai/ui/diff-viewer/diff-file-list";
import { parseUnifiedDiff } from "@/registry/ai/ui/diff-viewer/diff-model";
import { DiffViewer } from "@/registry/ai/ui/diff-viewer/diff-viewer";

const before = `import { format } from "date-fns";

export interface Invoice {
  id: string;
  total: number;
  issuedAt: Date;
}

export function label(invoice: Invoice): string {
  return \`#\${invoice.id}\`;
}

export function due(invoice: Invoice): Date {
  const date = new Date(invoice.issuedAt);
  date.setDate(date.getDate() + 30);
  return date;
}

export function line(invoice: Invoice): string {
  return \`\${label(invoice)} · \${invoice.total} €\`;
}

export function summary(invoices: Invoice[]): string {
  const sum = invoices.reduce((a, i) => a + i.total, 0);
  return \`\${invoices.length} invoices, \${sum} €\`;
}
`;

const after = `import { format } from "date-fns";

export interface Invoice {
  id: string;
  total: number;
  currency: "EUR" | "USD";
  issuedAt: Date;
}

export function label(invoice: Invoice): string {
  return \`#\${invoice.id}\`;
}

export function due(invoice: Invoice, days = 30): Date {
  const date = new Date(invoice.issuedAt);
  date.setDate(date.getDate() + days);
  return date;
}

export function line(invoice: Invoice): string {
  return \`\${label(invoice)} · \${money(invoice.total, invoice.currency)}\`;
}

export function summary(invoices: Invoice[]): string {
  const sum = invoices.reduce((a, i) => a + i.total, 0);
  return \`\${invoices.length} invoices, \${sum} €\`;
}
`;

const patch = `diff --git a/src/lib/money.ts b/src/lib/money.ts
new file mode 100644
--- /dev/null
+++ b/src/lib/money.ts
@@ -0,0 +1,6 @@
+export function money(amount: number, currency: "EUR" | "USD"): string {
+  return new Intl.NumberFormat("en-US", {
+    style: "currency",
+    currency,
+  }).format(amount);
+}
diff --git a/src/routes/invoices.tsx b/src/routes/invoices.tsx
--- a/src/routes/invoices.tsx
+++ b/src/routes/invoices.tsx
@@ -4,7 +4,7 @@ import { Table } from "@/components/ui/table";
 export function Invoices({ invoices }: { invoices: Invoice[] }) {
   return (
     <Table>
-      {invoices.map((i) => <Row key={i.id} text={label(i)} />)}
+      {invoices.map((i) => <Row key={i.id} text={line(i)} />)}
     </Table>
   );
 }
@@ -40,6 +40,5 @@ function Row({ text }: { text: string }) {
   return (
     <tr>
-      <td className="px-2">{text}</td>
-      <td />
+      <td className="px-2 tabular-nums">{text}</td>
     </tr>
   );
diff --git a/src/legacy/format.ts b/src/legacy/format.ts
deleted file mode 100644
--- a/src/legacy/format.ts
+++ /dev/null
@@ -1,3 +0,0 @@
-export function euro(n: number) {
-  return n + " €";
-}
`;

const files = parseUnifiedDiff(patch);

export default function DiffViewerDemo() {
  return <DiffViewer path="src/lib/invoice.ts" oldText={before} newText={after} className="w-[44rem] max-w-full" />;
}

function FilesDemo() {
  const [path, setPath] = useState(files[0]?.path ?? "");
  const file = files.find((f) => f.path === path) ?? files[0];
  return (
    <div className="grid w-[44rem] max-w-full gap-3">
      <DiffFileList files={files} value={path} onValueChange={setPath} />
      {file ? <DiffViewer key={file.path} file={file} /> : null}
    </div>
  );
}

export const variants = {
  "Side by side": () => (
    <DiffViewer
      path="src/lib/invoice.ts"
      oldText={before}
      newText={after}
      defaultMode="split"
      className="w-[44rem] max-w-full"
    />
  ),
  "Several files": FilesDemo,
  "Wrapped, no numbers": () => <DiffViewer file={files[1]} wrap lineNumbers={false} className="w-96 max-w-full" />,
};

export const props = [
  { name: "file", type: "DiffFile", description: "{ path, oldPath?, status?, hunks, binary?, language? }" },
  { name: "oldText / newText / path", type: "string", description: "Diff two texts instead of passing hunks." },
  { name: "mode / defaultMode / onModeChange", type: '"unified" | "split"', default: '"unified"' },
  {
    name: "context",
    type: "number",
    default: "3",
    description: "Unchanged lines kept around a change; longer runs fold.",
  },
  {
    name: "wrap",
    type: "boolean",
    description: "Wrap long lines (true) or scroll sideways (false). By default they wrap in a narrow box only.",
  },
  { name: "lineNumbers / highlight", type: "boolean", default: "true" },
  { name: "parseUnifiedDiff(text)", type: "DiffFile[]", description: "From `git diff` output." },
  {
    name: "DiffFileList",
    type: "{ files, value?, onValueChange?, renderActions? }",
    description: "The changed files.",
  },
];
