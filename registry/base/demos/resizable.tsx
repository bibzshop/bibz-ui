import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/base/ui/resizable";

function Pane({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="flex h-full min-h-24 flex-col items-center justify-center gap-0.5 p-4 text-center">
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{meta}</span>
    </div>
  );
}

export default function ResizableDemo() {
  return (
    <ResizablePanelGroup
      orientation="horizontal"
      className="h-72 w-full max-w-2xl rounded-(--card-radius) border border-line"
    >
      <ResizablePanel defaultSize="28%" minSize="18%">
        <Pane title="Explorer" meta="148 files" />
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="72%">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="65%">
            <Pane title="Editor" meta="app/routes/checkout.tsx" />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize="35%" minSize="15%">
            <Pane title="Terminal" meta="pnpm dev, ready in 412 ms" />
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
