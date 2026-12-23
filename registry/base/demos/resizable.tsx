import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/base/ui/resizable";
import { FileIcon, FolderIcon } from "@/registry/core/lib/icons";

const FILES = ["cart.tsx", "checkout.tsx", "receipt.tsx", "shipping.tsx"];

const CODE = `export default function Checkout() {
  const cart = useCart();
  if (cart.empty) return <EmptyCart />;
  return <Steps cart={cart} />;
}`;

export default function ResizableDemo() {
  return (
    <ResizablePanelGroup
      orientation="horizontal"
      className="h-80! w-full max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised"
    >
      <ResizablePanel defaultSize="30%" minSize="20%" maxSize="50%">
        <div className="h-full bg-surface-sunken/50 p-2 text-sm">
          <p className="flex h-7 items-center gap-2 truncate px-2 text-muted-foreground">
            <FolderIcon aria-hidden className="size-4 shrink-0" />
            routes
          </p>
          <ul className="pl-3">
            {FILES.map((file) => (
              <li
                key={file}
                className="flex h-7 items-center gap-2 rounded-md px-2 data-[current=true]:bg-accent data-[current=true]:text-accent-foreground"
                data-current={file === "checkout.tsx"}
              >
                <FileIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{file}</span>
              </li>
            ))}
          </ul>
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle aria-label="Resize the file list" />
      <ResizablePanel defaultSize="70%">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="66%" minSize="30%">
            <pre className="h-full overflow-hidden p-4 font-mono text-xs leading-6 whitespace-pre-wrap">{CODE}</pre>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize the terminal" />
          <ResizablePanel defaultSize="34%" minSize="15%">
            <div className="h-full overflow-hidden bg-surface-sunken/50 p-4 font-mono text-xs leading-6 text-muted-foreground">
              <p>$ pnpm dev</p>
              <p>ready in 412 ms</p>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

export const props = [
  { name: "orientation", type: '"horizontal" | "vertical"', description: "On ResizablePanelGroup." },
  { name: "defaultSize / minSize / maxSize", type: "number | string", description: 'On ResizablePanel ("50%", 200…).' },
  { name: "withHandle", type: "boolean", default: "false", description: "On ResizableHandle: a visible grip." },
];
