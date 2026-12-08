import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/base/ui/resizable";

export default function ResizableDemo() {
  return (
    <ResizablePanelGroup orientation="horizontal" className="max-w-md rounded-(--card-radius) border">
      <ResizablePanel defaultSize="50%">
        <div className="flex h-48 items-center justify-center p-6 text-sm font-semibold">One</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="50%">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="40%">
            <div className="flex h-full items-center justify-center p-6 text-sm font-semibold">Two</div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="60%">
            <div className="flex h-full items-center justify-center p-6 text-sm font-semibold">Three</div>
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
