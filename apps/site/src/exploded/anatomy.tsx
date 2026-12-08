/**
 * Anatomy: an exploded view with its controls and the list of the parts it
 * found, each line keyed to the callout of the same number.
 */
import { type ReactNode, useEffect, useState } from "react";
import { Label } from "@/registry/base/ui/label";
import { Switch } from "@/registry/base/ui/switch";
import { cn } from "@/registry/core/lib/utils";
import { type ExplodedInfo, type ExplodedPart, ExplodedView } from "./exploded-view";

export function PartsList({
  parts,
  active,
  onActiveChange,
  format = (name) => name,
  className,
}: {
  parts: readonly ExplodedPart[];
  active: string | null;
  onActiveChange: (name: string | null) => void;
  /** How a part's name is written (`card-header`, or `<CardHeader>`). */
  format?: (name: string) => string;
  className?: string;
}) {
  return (
    <ol className={cn("font-mono text-[12.5px] leading-[1.9]", className)}>
      {parts.map((p) => (
        <li key={p.name}>
          <button
            type="button"
            onPointerEnter={() => onActiveChange(p.name)}
            onPointerLeave={() => onActiveChange(null)}
            onFocus={() => onActiveChange(p.name)}
            onBlur={() => onActiveChange(null)}
            className={cn(
              "flex w-full items-center gap-3 px-3 text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none",
              active === p.name && "bg-accent text-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full border px-1 text-[10px] tabular-nums",
                active === p.name ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
              )}
            >
              {p.n}
            </span>
            <span className="truncate" style={{ paddingLeft: `${Math.min(p.level, 6) * 0.9}rem` }}>
              {format(p.name)}
            </span>
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {p.portal ? "portal" : p.count > 1 ? `×${p.count}` : ""}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export function Anatomy({
  children,
  stageClassName,
  className,
}: {
  children: ReactNode;
  stageClassName?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [found, setFound] = useState<{ parts: readonly ExplodedPart[]; info: ExplodedInfo }>({
    parts: [],
    info: { source: "slots" },
  });
  // Mounted assembled, then taken apart: the first thing the tab shows is the component opening.
  useEffect(() => {
    const id = setTimeout(() => setOpen(true), 150);
    return () => clearTimeout(id);
  }, []);

  const { parts, info } = found;
  return (
    <div className={cn("grid gap-2 lg:grid-cols-[minmax(0,1fr)_19rem]", className)}>
      <ExplodedView
        trigger="toggle"
        open={open}
        active={active}
        onActiveChange={setActive}
        onParts={(p, i) => setFound({ parts: p, info: i })}
        className="h-[32rem] overflow-hidden rounded-(--card-radius) border border-line bg-surface-page surface-page"
        stageClassName={stageClassName}
      >
        {children}
      </ExplodedView>
      <div className="flex min-h-0 flex-col rounded-(--card-radius) border border-line lg:h-[32rem]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Label htmlFor="anatomy-open">Taken apart</Label>
          <Switch id="anatomy-open" checked={open} onCheckedChange={setOpen} />
        </div>
        <p className="border-b border-line px-4 py-3 text-sm text-muted-foreground">
          {parts.length === 0
            ? "One element, nothing to take apart: style it with className."
            : info.source === "slots"
              ? `${parts.length} named parts. Each takes a className and can be replaced; target one in CSS with [data-slot="…"].`
              : info.single
                ? `One named part, ${info.single}. Its inner elements are shown instead.`
                : "No named parts here. The elements it renders are shown instead."}
          {parts.some((p) => p.portal) && " What it opens in a portal is listed, and outlined where it is."}
        </p>
        <PartsList
          parts={parts}
          active={active}
          onActiveChange={setActive}
          className="min-h-0 flex-1 overflow-y-auto py-2"
        />
      </div>
    </div>
  );
}
