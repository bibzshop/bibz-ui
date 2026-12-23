/**
 * What the studio's panel is made of: `Section`, `Fold` (advanced settings,
 * closed), `SliderRow` (paints while it moves, writes when it is let go),
 * `Pick` (a choice shown by its preview), `ColorDot`, and `Mini`, a small
 * living screen in any theme.
 */
import { type ReactNode, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from "@/registry/base/ui/color-picker";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Check, ChevronDown, RotateCcw } from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { ThemeFrame } from "./live";
import { useStudioContext } from "./state";

export function Section({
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
    <section aria-label={title} className={cn("space-y-2.5", className)}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A quiet text button in a section's header: reset, replay. */
export function SectionAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-mr-1.5 inline-flex h-6 items-center gap-1 rounded-sm px-1.5 text-xs text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3"
    >
      {children}
    </button>
  );
}

export const ResetAction = ({ onClick, children = "Reset" }: { onClick: () => void; children?: ReactNode }) => (
  <SectionAction onClick={onClick}>
    <RotateCcw /> {children}
  </SectionAction>
);

/** Advanced settings: one line until it is opened. */
export function Fold({ title, summary, children }: { title: string; summary?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="border-t border-line">
      <summary className="-mx-2 flex h-11 cursor-pointer list-none items-center gap-2 rounded-(--field-radius) px-2 text-[13px] font-medium transition-colors duration-fast hover:bg-accent/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span className="shrink-0">{title}</span>
        <span className="ml-auto truncate text-xs font-normal text-muted-foreground">{summary}</span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-fast motion-reduced:transition-none",
            open && "rotate-180",
          )}
        />
      </summary>
      {open && <div className="space-y-4 pt-1 pb-4">{children}</div>}
    </details>
  );
}

export const Folds = ({ children }: { children: ReactNode }) => (
  <div className="border-b border-line empty:hidden">{children}</div>
);

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  format = String,
  update,
  onReset,
  shown,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  /** The theme with this value. */
  update: (theme: Theme, value: number) => Theme;
  /** Given while the value overrides a default. */
  onReset?: () => void;
  /** What to read at rest instead of the number ("style's own"). */
  shown?: string;
}) {
  const { draft, commit } = useStudioContext();
  const [moving, setMoving] = useState<number | null>(null);
  return (
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between gap-2 text-[13px]">
        <span>{label}</span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
          {onReset && (
            <button
              type="button"
              aria-label={`Reset ${label.toLowerCase()}`}
              onClick={onReset}
              className="grid size-6 place-items-center rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
          {moving === null && shown ? shown : format(moving ?? value)}
        </span>
      </div>
      <Slider
        aria-label={label}
        formatValue={format}
        value={[moving ?? value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => {
          if (v === undefined) return;
          setMoving(v);
          draft((t) => update(t, v));
        }}
        onValueCommit={() => {
          commit();
          setMoving(null);
        }}
      />
    </div>
  );
}

/** A choice shown by its preview: the preview is a picture, the button lies over it. */
export function Pick({
  label,
  title,
  selected,
  onSelect,
  children,
  caption = true,
  className,
}: {
  label: string;
  /** Said on hover: what it does. */
  title?: string;
  selected: boolean;
  onSelect: () => void;
  children?: ReactNode;
  /** Writes the label under the preview. */
  caption?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("group/pick relative min-w-0", className)}>
      {children && (
        <div
          className={cn(
            "relative overflow-hidden rounded-(--field-radius) border border-line transition-[border-color,box-shadow] duration-fast group-hover/pick:border-line-strong",
            selected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
          )}
        >
          {children}
        </div>
      )}
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        title={title}
        onClick={onSelect}
        className={cn(
          "w-full rounded-(--field-radius) text-left outline-none after:absolute after:inset-0 after:z-10 after:rounded-(--field-radius) focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
          caption
            ? cn(
                "block truncate pt-1.5 text-xs text-muted-foreground transition-colors duration-fast group-hover/pick:text-foreground",
                selected && "font-medium text-foreground",
              )
            : "absolute inset-0",
        )}
      >
        {caption && label}
      </button>
      {selected && !caption && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-(--card-shadow)"
        >
          <Check className="size-3" />
        </span>
      )}
    </div>
  );
}

/** A colour: its swatch opens the picker, the stage follows while it moves. */
export function ColorDot({
  label,
  value,
  update,
  className,
}: {
  label: string;
  value: string | undefined;
  update: (theme: Theme, hex: string) => Theme;
  className?: string;
}) {
  const { draft } = useStudioContext();
  return (
    <ColorPicker
      label={label}
      value={value?.startsWith("#") ? value : "#808080"}
      onValueChange={(hex) => draft((t) => update(t, hex), true)}
    >
      <ColorPickerTrigger asChild>
        <button
          type="button"
          aria-label={value ? `${label}: ${value}` : `${label}: the style's own`}
          className={cn(
            "size-7 shrink-0 rounded-(--field-radius) border border-line-strong outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            !value && "bg-[repeating-linear-gradient(45deg,var(--line-strong)_0_2px,transparent_2px_6px)]",
            className,
          )}
          style={value ? { backgroundColor: value } : undefined}
        />
      </ColorPickerTrigger>
      <ColorPickerContent />
    </ColorPicker>
  );
}

/** Why a setting would show nothing, with the way out. */
export function Hint({ children, action, onAction }: { children: ReactNode; action: string; onAction: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-(--field-radius) bg-muted px-3 py-2 text-xs text-pretty text-muted-foreground">
      <p className="min-w-0 flex-1">{children}</p>
      <Button type="button" size="xs" variant="outline" onClick={onAction}>
        {action}
      </Button>
    </div>
  );
}

/* ── miniatures ──────────────────────────────────────────────────────────── */

const BARS = [38, 62, 46, 80, 58, 100, 72] as const;

/** The real components at half size, wearing any theme. Its bars grow in that theme's own motion on hover. */
export function Mini({ theme, name, className }: { theme: Theme; name?: string; className?: string }) {
  return (
    <ThemeFrame theme={theme} className={cn("h-28", className)}>
      <div className="absolute top-0 left-0 flex size-[200%] origin-top-left scale-50 flex-col p-3.5">
        <Card padding="none" className="min-h-0 flex-1 justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-[26px] leading-tight font-semibold type-display">{name ?? "Aa"}</span>
            {name ? <Switch defaultChecked tabIndex={-1} /> : <Badge>New</Badge>}
          </div>
          <div className="flex min-h-0 flex-1 items-end gap-1.5">
            {BARS.map((h, i) => (
              <span
                key={h}
                data-studio-bar
                className={cn("flex-1 rounded-[2px]", i === 5 ? "bg-primary" : "bg-chart-1/45")}
                style={{ height: `${h}%`, "--i": i } as React.CSSProperties}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <Button size="sm" tabIndex={-1}>
              Publish
            </Button>
            <Button size="sm" variant="outline" tabIndex={-1}>
              Later
            </Button>
          </div>
        </Card>
      </div>
    </ThemeFrame>
  );
}

/** A card, a line and two buttons: enough to tell a style or a material apart at the size of a stamp. */
export function Stamp({ theme, className }: { theme: Theme; className?: string }) {
  return (
    <ThemeFrame theme={theme} className={cn("h-16", className)}>
      <div className="absolute top-0 left-0 flex size-[200%] origin-top-left scale-50 p-3">
        <Card padding="none" className="flex-1 justify-center gap-3 p-4">
          <span className="text-xl leading-none font-semibold type-display">Aa</span>
          <div className="flex gap-2">
            <Button size="xs" tabIndex={-1} className="min-w-0 flex-1" />
            <Button size="xs" variant="outline" tabIndex={-1} className="min-w-0 flex-1" />
          </div>
        </Card>
      </div>
    </ThemeFrame>
  );
}
