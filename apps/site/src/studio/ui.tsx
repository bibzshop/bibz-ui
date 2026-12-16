/**
 * The studio's building blocks: a layer's introduction, sections, labelled
 * fields, option cards, and `ThemeTile`, a box that renders its children in
 * any theme (the whole theme is scoped to the box, so a card can show a style,
 * a material or a backdrop before you pick it).
 */
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Slider } from "@/registry/base/ui/slider";
import type { FontId } from "@/registry/core/lib/fonts";
import { Check, Info } from "@/registry/core/lib/icons";
import { applyTheme, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { loadFont } from "../fonts";

export interface LayerProps {
  readonly theme: Theme;
  readonly onChange: (next: Theme | ((current: Theme) => Theme)) => void;
}

export function LayerIntro({
  title,
  lead,
  affects,
  children,
}: {
  title: string;
  lead: ReactNode;
  /** What this layer reaches in the interface. */
  affects?: readonly string[];
  children?: ReactNode;
}) {
  return (
    <header className="space-y-2.5 border-b border-line pb-4">
      <h2 className="text-lg leading-tight font-semibold tracking-tight type-display">{title}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{lead}</p>
      {affects && affects.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">Changes</span>
          {affects.map((a) => (
            <Badge key={a} variant="outline" size="sm">
              {a}
            </Badge>
          ))}
        </div>
      )}
      {children}
    </header>
  );
}

export function Section({
  title,
  hint,
  action,
  children,
  className,
}: {
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-3 border-b border-line py-5 last:border-b-0", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {hint && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Field({
  label,
  value,
  hint,
  children,
}: {
  label: string;
  value?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        {value !== undefined && <span className="font-mono text-muted-foreground tabular-nums">{value}</span>}
      </div>
      {children}
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SliderField({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  format = (v: number) => String(v),
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label} value={format(value)} hint={hint}>
      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => v !== undefined && onChange(v)}
      />
    </Field>
  );
}

/** A selectable card: a preview on top, a name, a line of meta and a description. */
export function OptionCard({
  selected,
  onSelect,
  title,
  meta,
  description,
  preview,
  className,
}: {
  selected: boolean;
  onSelect: () => void;
  title: ReactNode;
  meta?: ReactNode;
  description?: ReactNode;
  preview?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "group flex min-w-0 flex-col gap-2 rounded-(--card-radius) border border-line bg-card p-2 text-left transition-[border-color,background-color,box-shadow] duration-fast hover:border-line-strong hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring",
        selected && "border-primary bg-selected/60 ring-1 ring-primary/40",
        className,
      )}
    >
      {preview}
      <span className="block min-w-0 px-0.5">
        <span className="flex items-center justify-between gap-1">
          <span className="truncate text-sm font-medium text-foreground">{title}</span>
          {selected && <Check className="size-3.5 shrink-0 text-primary" />}
        </span>
        {meta && <span className="block truncate font-mono text-[10px] text-muted-foreground">{meta}</span>}
        {description && (
          <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{description}</span>
        )}
      </span>
    </button>
  );
}

/** A short explanation set apart from the controls. */
export function Note({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-line bg-surface-sunken px-3 py-2 text-xs leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

/** `Style default` / `reset` link next to a value that overrides the style. */
export function ResetLink({
  disabled,
  onClick,
  children = "Use the style's",
}: {
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <Button type="button" variant="link" size="xs" disabled={disabled} onClick={onClick} className="h-auto px-0">
      {children}
    </Button>
  );
}

/** Renders its children in `theme`, scoped to the box (style, palette, mode, material, backdrop, fonts). */
export function ThemeTile({
  theme,
  className,
  style,
  children,
}: {
  theme: Theme;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current) applyTheme(ref.current, theme);
    for (const face of [theme.fonts.display, theme.fonts.body]) if (face !== "style") void loadFont(face as FontId);
  }, [theme]);
  return (
    <div
      ref={ref}
      aria-hidden
      inert
      style={style}
      className={cn(
        "relative overflow-hidden rounded-[calc(var(--card-radius)-3px)] bg-background text-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A miniature screen: a card with a heading, a line of text, a primary and a secondary button. */
export function TileSample({ title = "Aa Sample" }: { title?: string }) {
  return (
    <div className="flex h-full flex-col justify-end p-2">
      <div className="space-y-1.5 rounded-(--card-radius) border border-line bg-card surface-card p-2 shadow-(--card-shadow)">
        <div className="truncate text-xs leading-none font-semibold type-display">{title}</div>
        <div className="h-1 w-3/4 rounded-full bg-muted-foreground/30" />
        <div className="flex gap-1">
          <span className="rounded-(--button-radius) bg-primary px-1.5 py-0.5 text-[9px] font-medium text-primary-foreground">
            Save
          </span>
          <span className="rounded-(--button-radius) border border-line bg-background px-1.5 py-0.5 text-[9px] text-foreground">
            Cancel
          </span>
        </div>
      </div>
    </div>
  );
}
