/**
 * Spinner — a loading indicator.
 */
import { Loader2Icon } from "@/registry/core/lib/icons";

import { cn } from "@/registry/core/lib/utils";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return <Loader2Icon role="status" aria-label="Loading" className={cn("size-4 animate-spin", className)} {...props} />;
}

export { Spinner };
