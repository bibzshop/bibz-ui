"use client";

import * as ResizablePrimitive from "react-resizable-panels";
import { GripVerticalIcon } from "@/registry/core/lib/icons";
/**
 * Resizable — panels separated by draggable handles (react-resizable-panels).
 * Parts: ResizablePanelGroup (`orientation`), ResizablePanel (`defaultSize`, `minSize`), ResizableHandle (`withHandle`).
 */
import { cn } from "@/registry/core/lib/utils";

function ResizablePanelGroup({ className, ...props }: ResizablePrimitive.GroupProps) {
  return (
    <ResizablePrimitive.Group
      data-slot="resizable-panel-group"
      className={cn("flex h-full w-full aria-[orientation=vertical]:flex-col", className)}
      {...props}
    />
  );
}

function ResizablePanel({ ...props }: ResizablePrimitive.PanelProps) {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

function ResizableHandle({
  withHandle,
  className,
  ...props
}: ResizablePrimitive.SeparatorProps & {
  withHandle?: boolean;
}) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        "group/handle relative z-10 flex w-px cursor-col-resize items-center justify-center bg-border outline-none transition-[background-color,box-shadow] duration-fast ease-standard after:absolute after:inset-y-0 after:left-1/2 after:w-3 after:-translate-x-1/2 pointer-coarse:after:w-6 hover:bg-line-strong data-[separator=active]:bg-ring data-[separator=active]:shadow-[0_0_0_1px_var(--ring)] focus-visible:bg-ring focus-visible:shadow-[0_0_0_1px_var(--ring)] aria-[orientation=horizontal]:cursor-row-resize aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-3 aria-[orientation=horizontal]:pointer-coarse:after:h-6 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 [&[aria-orientation=horizontal]>div]:rotate-90",
        className,
      )}
      {...props}
    >
      {withHandle && (
        <div className="z-10 flex h-6 w-3.5 shrink-0 items-center justify-center rounded-[min(var(--button-radius),--spacing(1.5))] border bg-surface-raised text-muted-foreground transition-[color,border-color,scale] duration-fast ease-standard group-hover/handle:border-line-strong group-hover/handle:text-foreground group-data-[separator=active]/handle:scale-110 group-data-[separator=active]/handle:border-ring group-data-[separator=active]/handle:text-foreground motion-reduced:transition-none">
          <GripVerticalIcon className="size-2.5" />
        </div>
      )}
    </ResizablePrimitive.Separator>
  );
}

export { ResizableHandle, ResizablePanel, ResizablePanelGroup };
