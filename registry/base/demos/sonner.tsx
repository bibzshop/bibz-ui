import { toast } from "sonner";

import { Button } from "@/registry/base/ui/button";
import { Toaster } from "@/registry/base/ui/sonner";

export default function SonnerDemo() {
  return (
    <>
      <Toaster />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="outline"
          onClick={() =>
            toast("Design review moved", {
              description: "Thursday, 14 May at 10:30, Studio B",
              action: { label: "Undo", onClick: () => {} },
            })
          }
        >
          Default
        </Button>
        <Button variant="outline" onClick={() => toast.success("Invoice INV-2048 sent to Acme Corp")}>
          Success
        </Button>
        <Button variant="outline" onClick={() => toast.info("3 teammates joined the workspace")}>
          Info
        </Button>
        <Button
          variant="outline"
          onClick={() => toast.warning("Storage is 92% full", { description: "Free up space or upgrade your plan." })}
        >
          Warning
        </Button>
        <Button
          variant="outline"
          onClick={() => toast.error("Payment failed", { description: "Your card was declined." })}
        >
          Error
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.promise(new Promise<void>((resolve) => setTimeout(resolve, 2200)), {
              loading: "Exporting report…",
              success: "Report exported",
              error: "Export failed",
            })
          }
        >
          Loading
        </Button>
      </div>
    </>
  );
}

export const props = [
  { name: "theme", type: '"light" | "dark" | "system"', default: '"system"' },
  {
    name: "position",
    type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
    default: '"bottom-right"',
  },
];
