import type * as React from "react";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from "@/registry/base/ui/sheet";

export function DetailSheet({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <div className="flex flex-col gap-4 pb-4">{children}</div>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
