/**
 * Anatomy: an exploded view with its camera controls, the tree of the parts
 * it found (each line keyed to the callout of the same number) and the facts
 * of the selected part.
 *
 * Big components stay readable: the scene is fitted to the frame, repeated
 * parts share one layer, a branch of the tree folds (its parts ride on it),
 * and "Isolate" takes apart only the selected part while the camera frames it.
 */
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Label } from "@/registry/base/ui/label";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Toggle } from "@/registry/base/ui/toggle";
import {
  ChevronRight,
  Focus,
  Hand,
  MousePointer2,
  RotateCcw,
  RotateCw,
  Scan,
  X,
  ZoomIn,
  ZoomOut,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  type ExplodedControls,
  type ExplodedInfo,
  type ExplodedPart,
  ExplodedView,
  partComponent,
} from "./exploded-view";

/**
 * The branches folded at first: none for a small component; for one with many parts or a deep
 * tree, every branch from the level where the detail starts to repeat.
 */
function autoFold(parts: readonly ExplodedPart[]): ReadonlySet<string> {
  const deepest = Math.max(0, ...parts.map((p) => p.level));
  const level = parts.length > 14 ? 3 : deepest > 5 ? 4 : null;
  if (level === null) return new Set();
  const parents = new Set(parts.map((p) => p.parent).filter((x): x is string => !!x));
  return new Set(parts.filter((p) => p.level >= level && parents.has(p.name)).map((p) => p.name));
}

export function PartsList({
  parts,
  active,
  onActiveChange,
  format = (name) => name,
  className,
  selected,
  onSelect,
  collapsed,
  onToggle,
}: {
  parts: readonly ExplodedPart[];
  active: string | null;
  onActiveChange: (name: string | null) => void;
  /** How a part's name is written (`card-header`, or `<CardHeader>`). */
  format?: (name: string) => string;
  className?: string;
  /** The selected part: clicking a line selects it, clicking it again lets go. */
  selected?: string | null;
  onSelect?: (name: string | null) => void;
  /** Folded parts: their children are hidden here and ride on them in the view. */
  collapsed?: ReadonlySet<string>;
  onToggle?: (name: string) => void;
}) {
  const kids = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of parts) if (p.parent) m.set(p.parent, (m.get(p.parent) ?? 0) + 1);
    return m;
  }, [parts]);
  const byName = useMemo(() => new Map(parts.map((p) => [p.name, p])), [parts]);
  const hidden = (p: ExplodedPart) => {
    for (let up = p.parent ? byName.get(p.parent) : undefined; up; up = up.parent ? byName.get(up.parent) : undefined) {
      if (collapsed?.has(up.name)) return true;
    }
    return false;
  };
  return (
    <ol className={cn("font-mono text-[12.5px] leading-[1.9]", className)}>
      {parts
        .filter((p) => !hidden(p))
        .map((p) => {
          const on = active === p.name || selected === p.name;
          const children = kids.get(p.name) ?? 0;
          const folded = collapsed?.has(p.name) === true;
          const indent = `${Math.min(p.level, 8) * 0.8}rem`;
          return (
            <li key={p.name} className={cn("relative flex items-center", selected === p.name && "bg-accent")}>
              {onToggle && children > 0 && (
                <button
                  type="button"
                  aria-label={`${folded ? "Unfold" : "Fold"} ${p.name}`}
                  aria-expanded={!folded}
                  title={folded ? "Unfold: take its parts apart" : "Fold: its parts ride on it"}
                  onClick={() => onToggle(p.name)}
                  className="absolute top-1/2 z-10 grid size-5 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  style={{ left: `calc(2.55rem + ${indent})` }}
                >
                  <ChevronRight className={cn("size-3.5 transition-transform", !folded && "rotate-90")} />
                </button>
              )}
              <button
                type="button"
                data-slot="anatomy-part"
                aria-pressed={onSelect ? selected === p.name : undefined}
                onPointerEnter={() => onActiveChange(p.name)}
                onPointerLeave={() => onActiveChange(null)}
                onFocus={() => onActiveChange(p.name)}
                onBlur={() => onActiveChange(null)}
                onClick={onSelect ? () => onSelect(selected === p.name ? null : p.name) : undefined}
                className={cn(
                  "flex w-full min-w-0 items-center gap-3 px-3 text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none",
                  on && "text-foreground",
                  active === p.name && selected !== p.name && "bg-accent/60",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full border px-1 text-[10px] tabular-nums",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
                  )}
                >
                  {p.n}
                </span>
                <span className="truncate" style={{ paddingLeft: onToggle ? `calc(${indent} + 1.15rem)` : indent }}>
                  {format(p.name)}
                </span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                  {p.portal ? "portal" : folded && children > 0 ? `+${children}` : p.count > 1 ? `×${p.count}` : ""}
                </span>
              </button>
            </li>
          );
        })}
    </ol>
  );
}

function Facts({ part, onClose }: { part: ExplodedPart; onClose: () => void }) {
  const f = part.facts;
  const rows: [string, ReactNode][] = [["Component", `<${partComponent(part.name)}>`]];
  if (f) {
    rows.push(["Element", `<${f.tag}${f.role ? ` role="${f.role}"` : ""}>`]);
    rows.push(["Size", `${f.width} × ${f.height}`]);
  }
  if (part.count > 1) rows.push(["Instances", `×${part.count}`]);
  if (part.parent) rows.push(["Inside", part.parent]);
  for (const [k, v] of f?.attrs ?? []) rows.push([`data-${k}`, v || "—"]);
  if (f && !f.lifted && !part.portal) rows.push(["Layer", "rides on its parent"]);
  return (
    <section aria-label={`Part ${part.name}`} className="border-b border-line px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="truncate font-mono text-sm text-foreground">{part.name}</h3>
        <Button variant="ghost" size="icon-xs" aria-label="Clear selection" onClick={onClose}>
          <X />
        </Button>
      </div>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 font-mono text-[11.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="truncate text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      {f && f.tokens.length > 0 && (
        <ul aria-label="Style classes" className="mt-2 flex max-h-16 flex-wrap gap-1 overflow-y-auto">
          {f.tokens.map((t) => (
            <li key={t} className="rounded-sm border border-line px-1 font-mono text-[10.5px] text-muted-foreground">
              {t}
            </li>
          ))}
        </ul>
      )}
    </section>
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
  const [selected, setSelected] = useState<string | null>(null);
  const [inspect, setInspect] = useState(true);
  const [isolate, setIsolate] = useState(false);
  const [spread, setSpread] = useState(1);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  /** Folding is automatic until the user folds or unfolds a branch. */
  const foldedByHand = useRef(false);
  const controls = useRef<ExplodedControls>(null);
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
  const onParts = (p: readonly ExplodedPart[], i: ExplodedInfo) => {
    setFound({ parts: p, info: i });
    // A big component starts with its deep branches folded: the outline first, the detail on demand.
    if (!foldedByHand.current) {
      const fold = autoFold(p);
      setCollapsed((c) => (c.size === fold.size && [...fold].every((n) => c.has(n)) ? c : fold));
    }
  };
  const part = selected ? parts.find((p) => p.name === selected) : undefined;
  const select = (name: string | null) => {
    setSelected(name);
    if (name === null) setIsolate(false);
  };
  const toggle = (name: string) => {
    foldedByHand.current = true;
    setCollapsed((c) => {
      const next = new Set(c);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const bar = "flex items-center gap-0.5";
  return (
    <div data-slot="anatomy" className={cn("grid gap-2 lg:grid-cols-[minmax(0,1fr)_20rem]", className)}>
      <div className="flex min-w-0 flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-page surface-page">
        <div
          role="toolbar"
          aria-label="View"
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-background/80 px-2 py-1.5"
        >
          <div className={bar}>
            <Toggle
              size="sm"
              pressed={inspect}
              onPressedChange={setInspect}
              aria-label={inspect ? "Inspecting: clicks select parts" : "Using: clicks reach the component"}
              title={inspect ? "Inspect: click a layer to select it" : "Use: the component takes the clicks"}
            >
              {inspect ? <MousePointer2 /> : <Hand />}
              <span className="text-xs">{inspect ? "Inspect" : "Use"}</span>
            </Toggle>
            <Toggle
              size="sm"
              pressed={isolate && selected !== null}
              disabled={selected === null}
              onPressedChange={setIsolate}
              title="Take apart only the selected part"
            >
              <Focus />
              <span className="text-xs">Isolate</span>
            </Toggle>
          </div>
          <div className={bar}>
            <div className="mr-2 flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden>Spread</span>
              <Slider
                aria-label="Spread between layers"
                className="w-20"
                min={0.4}
                max={3}
                step={0.1}
                value={[spread]}
                onValueChange={(v) => setSpread(v[0] ?? 1)}
              />
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Turn left"
              onClick={() => controls.current?.rotate(0, -20)}
            >
              <RotateCcw />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Turn right"
              onClick={() => controls.current?.rotate(0, 20)}
            >
              <RotateCw />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom out"
              onClick={() => controls.current?.zoom(1 / 1.25)}
            >
              <ZoomOut />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Zoom in" onClick={() => controls.current?.zoom(1.25)}>
              <ZoomIn />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Reset the view"
              onClick={() => controls.current?.reset()}
            >
              <Scan />
            </Button>
          </div>
        </div>
        <div className="relative">
          <ExplodedView
            trigger="toggle"
            open={open}
            active={active}
            onActiveChange={setActive}
            onParts={onParts}
            orbit
            inspect={inspect && open}
            selected={selected}
            onSelect={select}
            isolate={isolate}
            spread={spread}
            collapsed={collapsed}
            controlsRef={controls}
            className="h-[26rem] overflow-hidden sm:h-[32rem]"
            stageClassName={stageClassName}
          >
            {children}
          </ExplodedView>
          <p className="pointer-events-none absolute bottom-2 left-3 hidden text-[11px] text-muted-foreground sm:block">
            Drag to turn · Shift-drag to move · Pinch or ⌘-scroll to zoom
          </p>
        </div>
      </div>
      <div className="flex min-h-0 flex-col rounded-(--card-radius) border border-line lg:h-[calc(32rem+2.75rem)]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Label htmlFor="anatomy-open">Taken apart</Label>
          <Switch id="anatomy-open" checked={open} onCheckedChange={setOpen} />
        </div>
        {part ? (
          <Facts part={part} onClose={() => select(null)} />
        ) : (
          <p className="border-b border-line px-4 py-3 text-sm text-muted-foreground">
            {parts.length === 0
              ? "One element, nothing to take apart: style it with className."
              : info.source === "slots"
                ? `${parts.length} named parts. Each takes a className and can be replaced; target one in CSS with [data-slot="…"]. Select one to read it.`
                : info.single
                  ? `One named part, ${info.single}. Its inner elements are shown instead.`
                  : "No named parts here. The elements it renders are shown instead."}
            {parts.some((p) => p.portal) && " What it opens in a portal is listed, and outlined where it is."}
          </p>
        )}
        <PartsList
          parts={parts}
          active={active}
          onActiveChange={setActive}
          selected={selected}
          onSelect={select}
          collapsed={collapsed}
          onToggle={toggle}
          className="max-h-80 min-h-0 flex-1 overflow-y-auto py-2 lg:max-h-none"
        />
      </div>
    </div>
  );
}
