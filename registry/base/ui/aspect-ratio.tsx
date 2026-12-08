"use client";

/**
 * AspectRatio — keeps its content at a given ratio.
 * Props: `ratio` (e.g. 16 / 9).
 */
import { AspectRatio as AspectRatioPrimitive } from "radix-ui";

function AspectRatio({ ...props }: React.ComponentProps<typeof AspectRatioPrimitive.Root>) {
  return <AspectRatioPrimitive.Root data-slot="aspect-ratio" {...props} />;
}

export { AspectRatio };
