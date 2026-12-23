import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/registry/base/ui/button";
import { Toaster } from "@/registry/base/ui/sonner";

const later = () => new Promise<void>((resolve) => setTimeout(resolve, 2200));

/** The transform keeps the toasts of the demo inside its frame. */
function Stage({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="relative flex h-96 w-full max-w-lg translate-0 justify-center overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken p-5">
      <div className="flex h-fit flex-wrap justify-center gap-2">{children}</div>
      <Toaster id={id} position="bottom-center" />
    </div>
  );
}

export default function SonnerDemo() {
  const toasterId = React.useId();
  const show = React.useMemo(
    () => ({
      default: () =>
        toast("Design review moved", {
          toasterId,
          description: "Thursday, May 14 at 10:30 AM",
          action: { label: "Undo", onClick: () => {} },
        }),
      success: () => toast.success("Invoice INV-2048 sent to Acme Corp", { toasterId }),
      warning: () =>
        toast.warning("Storage is 92% full", { toasterId, description: "Free up space or upgrade your plan." }),
      error: () =>
        toast.error("Payment failed", {
          toasterId,
          description: "The card ending in 4242 was declined.",
          action: { label: "Try again", onClick: () => {} },
        }),
      promise: () =>
        toast.promise(later, {
          toasterId,
          loading: "Exporting report…",
          success: "Report exported",
          error: "Export failed",
        }),
    }),
    [toasterId],
  );

  // Two toasts wait at first sight, so the stack is there to hover, swipe or dismiss.
  React.useEffect(() => {
    const ids = [
      toast.success("Invoice INV-2048 sent to Acme Corp", { toasterId, duration: 60_000 }),
      toast("Design review moved", {
        toasterId,
        duration: 60_000,
        description: "Thursday, May 14 at 10:30 AM",
        action: { label: "Undo", onClick: () => {} },
      }),
    ];
    return () => {
      for (const id of ids) toast.dismiss(id);
    };
  }, [toasterId]);

  return (
    <Stage id={toasterId}>
      <Button variant="outline" size="sm" onClick={show.default}>
        With an action
      </Button>
      <Button variant="outline" size="sm" onClick={show.success}>
        Success
      </Button>
      <Button variant="outline" size="sm" onClick={show.warning}>
        Warning
      </Button>
      <Button variant="outline" size="sm" onClick={show.error}>
        Error
      </Button>
      <Button variant="outline" size="sm" onClick={show.promise}>
        Promise
      </Button>
    </Stage>
  );
}

export const props = [
  { name: "theme", type: '"light" | "dark" | "system"', default: '"system"' },
  {
    name: "position",
    type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
    default: '"bottom-right"',
  },
  { name: "richColors", type: "boolean", default: "false", description: "Tint the toast with its status colour." },
  { name: "closeButton", type: "boolean", default: "false" },
  { name: "visibleToasts", type: "number", default: "3", description: "Toasts shown in the stack." },
];
