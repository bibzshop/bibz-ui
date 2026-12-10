/**
 * Reusable typography sliders and grouped font picker shared across Explore,
 * Compare, and Pairings views.
 */
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/registry/base/ui/select";
import { Slider } from "@/registry/base/ui/slider";
import { FONT_GENRES, FONTS, type FontId } from "@/registry/core/lib/fonts";
import { RotateCcw } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { DEFAULT_TYPOGRAPHY, SAMPLE_PRESETS, type TypographyControls, WEIGHT_OPTIONS } from "./data";

export function FontPicker({
  value,
  onChange,
  disabledIds,
  placeholder = "Pick a font…",
  ariaLabel,
  className,
}: {
  value: FontId | "";
  onChange: (id: FontId) => void;
  disabledIds?: ReadonlySet<FontId>;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as FontId)}>
      <SelectTrigger size="sm" aria-label={ariaLabel} className={cn("w-full min-w-44", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {FONT_GENRES.map((genre) => {
          const items = FONTS.filter((f) => f.genre === genre.id);
          return (
            <SelectGroup key={genre.id}>
              <SelectLabel>{genre.name}</SelectLabel>
              {items.map((font) => (
                <SelectItem key={font.id} value={font.id} disabled={disabledIds?.has(font.id)}>
                  <span>{font.name}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          );
        })}
      </SelectContent>
    </Select>
  );
}

function ControlSlider({
  label,
  valueText,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex min-w-36 flex-1 flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-[11px] text-foreground tabular-nums">{valueText}</span>
      </div>
      <Slider
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([v]) => {
          if (v !== undefined) onChange(v);
        }}
      />
    </div>
  );
}

export function TypographyControlBar({
  controls,
  onChange,
  sizeRange = { min: 14, max: 56 },
  showSampleInput = true,
  className,
}: {
  controls: TypographyControls;
  onChange: (next: TypographyControls) => void;
  sizeRange?: { readonly min: number; readonly max: number };
  showSampleInput?: boolean;
  className?: string;
}) {
  const isModified =
    controls.size !== DEFAULT_TYPOGRAPHY.size ||
    controls.weight !== DEFAULT_TYPOGRAPHY.weight ||
    controls.tracking !== DEFAULT_TYPOGRAPHY.tracking ||
    controls.leading !== DEFAULT_TYPOGRAPHY.leading;

  return (
    <div className={cn("space-y-3", className)}>
      {showSampleInput && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="h-8 min-w-56 flex-1"
            value={controls.sample}
            onChange={(e) => onChange({ ...controls, sample: e.target.value })}
            aria-label="Global sample text"
            placeholder="Type any phrase, headline, or numerals to preview live…"
          />
          <div className="flex flex-wrap items-center gap-1">
            {SAMPLE_PRESETS.map((preset) => {
              const active = controls.sample === preset.text;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...controls, sample: preset.text })}
                  className={cn(
                    "cursor-pointer rounded-pill border border-line px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                    active && "border-primary/40 bg-primary/10 font-medium text-primary hover:bg-primary/15",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-x-5 gap-y-3 rounded-(--card-radius) border border-line bg-surface-sunken/60 px-3.5 py-2.5">
        <ControlSlider
          label="Size"
          valueText={`${controls.size}px`}
          value={controls.size}
          min={sizeRange.min}
          max={sizeRange.max}
          step={1}
          onChange={(size) => onChange({ ...controls, size })}
        />

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Weight</span>
            <span className="font-mono text-[11px] text-foreground tabular-nums">{controls.weight}</span>
          </div>
          <div className="flex items-center gap-0.5 rounded-md border border-line bg-background p-0.5">
            {WEIGHT_OPTIONS.map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={controls.weight === w}
                onClick={() => onChange({ ...controls, weight: w })}
                className={cn(
                  "cursor-pointer rounded-sm px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums transition-colors hover:text-foreground",
                  controls.weight === w && "bg-primary text-primary-foreground hover:text-primary-foreground",
                )}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <ControlSlider
          label="Tracking"
          valueText={`${controls.tracking >= 0 ? "+" : ""}${controls.tracking.toFixed(3)}em`}
          value={controls.tracking}
          min={-0.06}
          max={0.16}
          step={0.005}
          onChange={(tracking) => onChange({ ...controls, tracking })}
        />

        <ControlSlider
          label="Line height"
          valueText={controls.leading.toFixed(2)}
          value={controls.leading}
          min={1.0}
          max={2.0}
          step={0.05}
          onChange={(leading) => onChange({ ...controls, leading })}
        />

        {isModified && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => onChange({ ...DEFAULT_TYPOGRAPHY, sample: controls.sample })}
            className="shrink-0"
          >
            <RotateCcw className="size-3" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
