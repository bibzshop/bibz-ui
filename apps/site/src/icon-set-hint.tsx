import { useIconSetStatus } from "@/registry/core/lib/icons";

/** "Loading…" or "could not load" next to the icon set buttons, while it matters. */
export function IconSetHint() {
  const { requested, status } = useIconSetStatus();
  if (status === "ready") return null;
  return (
    <span data-icon-status={status} role="status" className="text-xs text-muted-foreground">
      {status === "loading" ? `Loading ${requested}…` : `Could not load ${requested}: try again.`}
    </span>
  );
}
