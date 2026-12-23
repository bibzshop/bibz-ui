/**
 * Reusable typography sliders and grouped font picker shared across Explore,
 * Compare, and Pairings views.
 */
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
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
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { FONT_GENRES, FONTS, type FontId } from "@/registry/core/lib/fonts";
import { RotateCcw, SlidersHorizontal } from "@/registry/core/lib/icons";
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
        <span className="font-mono text-2xs text-foreground tabular-nums">{valueText}</span>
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
  const modified =
    controls.weight !== DEFAULT_TYPOGRAPHY.weight ||
    controls.tracking !== DEFAULT_TYPOGRAPHY.tracking ||
    controls.leading !== DEFAULT_TYPOGRAPHY.leading;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3", className)}>
      {showSampleInput && (
        <Input
          className="min-w-0 flex-1 basis-60"
          value={controls.sample}
          onChange={(e) => onChange({ ...controls, sample: e.target.value })}
          aria-label="Sample text"
          placeholder="Type the words to see"
        />
      )}
      <div className="flex w-52 items-center gap-3">
        <Slider
          aria-label="Size"
          min={sizeRange.min}
          max={sizeRange.max}
          step={1}
          value={[controls.size]}
          onValueChange={([size]) => size !== undefined && onChange({ ...controls, size })}
        />
        <span className="w-10 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
          {controls.size}px
        </span>
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm">
            <SlidersHorizontal />
            Adjust
            {modified && <span className="size-1.5 rounded-full bg-primary" />}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 space-y-5">
          {showSampleInput && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Sample</p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PRESETS.map((preset) => (
                  <ToggleChip
                    key={preset.id}
                    size="sm"
                    pressed={controls.sample === preset.text}
                    onClick={() => onChange({ ...controls, sample: preset.text })}
                  >
                    {preset.label}
                  </ToggleChip>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Weight</p>
            <SegmentedControl
              label="Weight"
              size="sm"
              stretch
              value={String(controls.weight)}
              onValueChange={(w) => onChange({ ...controls, weight: Number(w) })}
              options={WEIGHT_OPTIONS.map((w) => ({ value: String(w), label: String(w) }))}
            />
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
            min={1}
            max={2}
            step={0.05}
            onChange={(leading) => onChange({ ...controls, leading })}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={!modified}
            onClick={() => onChange({ ...DEFAULT_TYPOGRAPHY, sample: controls.sample, size: controls.size })}
          >
            <RotateCcw />
            Reset
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}
