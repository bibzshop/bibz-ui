/**
 * The studio's building blocks. For the bubble: `Group`, `Control` (says what
 * it reaches so the stage can point at it, and what it does so the bubble's
 * footer can explain it), `SliderRow`, `Tile`, `Note`. For the stage: `Spot`
 * (a region that lights up when a control reaching it is hovered or moved) and
 * `ThemeTile` (a box that renders its children in any theme).
 */
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import { Slider } from "@/registry/base/ui/slider";
import type { FontId } from "@/registry/core/lib/fonts";
import { Check, Info, RotateCcw } from "@/registry/core/lib/icons";
import { applyTheme, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { loadFont } from "../fonts";
import { focus, type ThemeUpdate, useFocused, useTouched } from "./state";

export interface PanelProps {
  readonly theme: Theme;
  readonly onChange: (next: ThemeUpdate) => void;
}

/* ── the bubble ──────────────────────────────────────────────────────────── */

export function Group({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-2.5 border-b border-line px-3.5 py-3.5 last:border-b-0", className)}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <h3 className="font-mono text-[10.5px] tracking-[0.09em] text-muted-foreground uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface Explain {
  /** What it reaches on the stage: `material.frost`, `radius`… */
  readonly k: string;
  /** Its name and what it does, shown in the bubble's footer while it is under the pointer. */
  readonly label: string;
  readonly hint?: string;
}

/** Wraps a control: while the pointer or the focus is on it, the stage points at what it reaches. */
export function Control({
  k,
  label,
  hint,
  className,
  children,
}: Explain & { className?: string; children: ReactNode }) {
  const on = () => focus.set({ key: k, label, hint });
  const off = () => focus.set((f) => (f.key === k ? { key: null } : f));
  return (
    <div className={className} onPointerEnter={on} onPointerLeave={off} onFocus={on} onBlur={off}>
      {children}
    </div>
  );
}

/** A small text button in a group's header (`Reset`, `Play`). */
export function GroupAction({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3"
    >
      {children}
    </button>
  );
}

export function SliderRow({
  k,
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  format = (v: number) => String(v),
  onChange,
  onReset,
  track,
}: Explain & {
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  /** Shown when the value overrides a default: back to it. */
  onReset?: () => void;
  /** A gradient shown as the slider's scale (a hue wheel, an intensity ramp). */
  track?: string;
}) {
  return (
    <Control k={k} label={label} hint={hint} className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
          {format(value)}
          {onReset && (
            <button
              type="button"
              aria-label={`Reset ${label}`}
              title="Back to the default"
              onClick={onReset}
              className="text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
        </span>
      </div>
      {track && <div className="h-1.5 rounded-full border border-line/60" style={{ background: track }} />}
      <Slider
        thumbProps={{ "aria-label": label }}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => v !== undefined && onChange(v)}
      />
    </Control>
  );
}

/** A choice: an optional preview, a name, a line of meta. */
export function Tile({
  k,
  label,
  hint,
  selected,
  onSelect,
  title,
  meta,
  preview,
  className,
}: Omit<Explain, "label"> & {
  label?: string;
  selected: boolean;
  onSelect: () => void;
  title: ReactNode;
  meta?: ReactNode;
  preview?: ReactNode;
  className?: string;
}) {
  return (
    <Control k={k} label={label ?? (typeof title === "string" ? title : k)} hint={hint} className="min-w-0">
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={cn(
          "group relative flex w-full min-w-0 flex-col gap-1.5 rounded-(--field-radius) border border-line bg-card p-1.5 text-left transition-[border-color,background-color] duration-fast hover:border-line-strong focus-visible:outline-2 focus-visible:outline-ring",
          selected && "border-primary bg-selected/60 ring-1 ring-primary/40",
          className,
        )}
      >
        {preview}
        <span className="flex min-w-0 items-center justify-between gap-1 px-0.5">
          <span className="min-w-0">
            <span className="block truncate text-[11.5px] leading-tight font-medium text-foreground">{title}</span>
            {meta && (
              <span className="block truncate font-mono text-[9.5px] leading-tight text-muted-foreground">{meta}</span>
            )}
          </span>
          {selected && <Check className="size-3 shrink-0 text-primary" />}
        </span>
      </button>
    </Control>
  );
}

/** Why a control may show nothing, with the way out. */
export function Note({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-(--field-radius) border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11.5px] leading-snug text-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0 text-warning" />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

/* ── the stage ───────────────────────────────────────────────────────────── */

/**
 * A region of the stage. It carries a dashed outline and its name while a
 * control that reaches it is under the pointer, and flashes when that control
 * moves: where to look, and proof that something changed.
 */
export function Spot({
  on,
  label,
  className,
  children,
}: {
  /** The keys that reach it (`material`, `radius`, `color.surface`…). */
  on: readonly string[];
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const tick = useTouched(on);
  const focused = useFocused(on);
  return (
    <div className={cn("relative", className)}>
      {children}
      {tick > 0 && <span key={tick} aria-hidden className="studio-flash" />}
      {focused && (
        <span aria-hidden className="studio-point">
          <span>{label}</span>
        </span>
      )}
    </div>
  );
}

/** Renders its children in `theme`, scoped to the box (style, palette, mode, material, backdrop, fonts). */
export function ThemeTile({
  theme,
  className,
  style,
  live = false,
  children,
}: {
  theme: Theme;
  className?: string;
  style?: CSSProperties;
  /** The content stays interactive (a stage panel) instead of being a picture (a choice's preview). */
  live?: boolean;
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
      aria-hidden={live ? undefined : true}
      inert={!live}
      style={style}
      className={cn("relative overflow-hidden bg-background text-foreground", className)}
    >
      {children}
    </div>
  );
}

/** A miniature screen: a card with a heading, a line of text and two buttons. */
export function TileSample({ title }: { title?: string }) {
  return (
    <div className="flex h-full flex-col justify-end p-1.5">
      <div className="space-y-1 rounded-(--card-radius) border border-line bg-card surface-card p-1.5 shadow-(--card-shadow)">
        {title && <div className="truncate text-[10px] leading-none font-semibold type-display">{title}</div>}
        <div className="h-1 w-3/4 rounded-full bg-muted-foreground/30" />
        <div className="flex gap-1">
          <span className="h-2.5 w-6 rounded-(--button-radius) bg-primary" />
          <span className="h-2.5 w-6 rounded-(--button-radius) border border-line bg-background" />
        </div>
      </div>
    </div>
  );
}
