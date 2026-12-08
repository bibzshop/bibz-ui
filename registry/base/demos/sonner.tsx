import { toast } from "sonner";

import { Button } from "@/registry/base/ui/button";
import { Toaster } from "@/registry/base/ui/sonner";

export default function SonnerDemo() {
  return (
    <>
      <Toaster />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() =>
            toast("Event has been created", {
              description: "Sunday, December 13 at 9:00 AM",
              action: { label: "Undo", onClick: () => {} },
            })
          }
        >
          Show toast
        </Button>
        <Button variant="outline" onClick={() => toast.success("Saved")}>
          Success
        </Button>
        <Button variant="outline" onClick={() => toast.error("Something went wrong")}>
          Error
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
