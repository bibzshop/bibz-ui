/**
 * Demo helper (not a registry item): remounts its children so an animation
 * that plays once can be watched again.
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { RotateCcw } from "@/registry/core/lib/icons";

export function Replay({ children, className }: { children: React.ReactNode; className?: string }) {
  const [key, setKey] = React.useState(0);
  return (
    <div className={className ?? "flex w-full flex-col items-center gap-6"}>
      <React.Fragment key={key}>{children}</React.Fragment>
      <Button variant="ghost" size="sm" onClick={() => setKey((k) => k + 1)}>
        <RotateCcw /> Replay
      </Button>
    </div>
  );
}
