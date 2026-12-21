/** A surface pinned to a corner or an edge of the model viewer (the toolbar's, or your own). */
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";

const modelViewerPanelVariants = cva("absolute z-10 m-2 text-sm", {
  variants: {
    position: {
      "top-left": "top-0 left-0",
      "top-right": "top-0 right-0",
      "bottom-left": "bottom-0 left-0",
      "bottom-right": "bottom-0 right-0",
      top: "top-0 left-1/2 -translate-x-1/2",
      bottom: "bottom-0 left-1/2 -translate-x-1/2",
    },
    variant: {
      floating: "rounded-(--overlay-radius) border bg-popover shadow-(--overlay-shadow) surface-overlay",
      plain: "",
    },
  },
  defaultVariants: { position: "top-left", variant: "floating" },
});

export interface ModelViewerPanelProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof modelViewerPanelVariants> {
  asChild?: boolean;
}

/** A surface pinned to a corner or an edge of the viewer. */
function ModelViewerPanel({ className, position, variant, asChild, ...props }: ModelViewerPanelProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="model-viewer-panel"
      data-position={position ?? "top-left"}
      className={cn(modelViewerPanelVariants({ position, variant }), className)}
      {...props}
    />
  );
}

export { ModelViewerPanel, modelViewerPanelVariants };
