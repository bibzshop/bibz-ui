"use client";

/**
 * ColorPicker — a colour in a popover: a saturation/brightness area, a hue
 * slider, swatches, a hex or OKLCH field and, where the browser has it, the
 * EyeDropper. Values are hex in and out, always normalised to lowercase
 * `#rrggbb`: `#FF8800`, `ff8800` and `#F80` all read as `#ff8800`, which is what
 * the field shows and what `onValueChange` sends. A controlled value is never
 * rewritten by the picker itself: `onValueChange` fires only on a change made in it.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (hex), `swatches` (hex[]),
 * `format` / `defaultFormat` (`hex` | `oklch`, what the text field shows; the trigger shows hex), `disabled`,
 * `label` (accessible name of the trigger), `size` (`sm` | `default` | `lg`), `id`,
 * `aria-invalid`, `aria-describedby`, `name` (hidden input).
 *
 * Parts: ColorPicker, ColorPickerTrigger (`asChild`), ColorPickerContent (the
 * popover), ColorPickerPanel (the same content, inline), ColorPickerArea,
 * ColorPickerHue, ColorPickerSwatches, ColorPickerInput,
 * ColorPickerEyeDropper. Helpers: `parseColor(text)` (hex or `oklch()` → hex),
 * `hexToOklch(hex)`.
 *
 *   <ColorPicker label="Accent" value={color} onValueChange={setColor} />
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { type FieldStateProps, fieldHeight, fieldTrigger } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Pipette } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/* ── colour maths ──────────────────────────────────────────────────────── */

type Rgb = [number, number, number];
type Hsv = { h: number; s: number; v: number };

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = Number.parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function rgbToHex([r, g, b]: Rgb) {
  return `#${[r, g, b]
    .map((c) =>
      Math.round(clamp(c) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function rgbToHsv([r, g, b]: Rgb): Hsv {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max };
}

function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** `{ l, c, h }` of a hex colour (Björn Ottosson's OKLab, sRGB). */
function hexToOklch(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, B);
  return { l: L, c, h: c < 1e-4 ? 0 : (Math.atan2(B, A) * 180) / Math.PI + (B < 0 ? 360 : 0) };
}

/** The nearest sRGB hex of an OKLCH colour (out-of-gamut channels are clipped). */
function oklchToHex(L: number, C: number, H: number) {
  const A = C * Math.cos((H * Math.PI) / 180);
  const B = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return rgbToHex([
    toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]);
}

const formatOklch = (hex: string) => {
  const { l, c, h } = hexToOklch(hex);
  return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
};

/** A hex (`#abc`, `#aabbcc`, with or without `#`) or `oklch(L C H)` (L as 0–1 or %) → `#rrggbb`, or null. */
function parseColor(text: string): string | null {
  const t = text.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(t);
  if (hex) return rgbToHex(hexToRgb(hex[1]!));
  const ok = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.%]+\s*)?\)$/.exec(t);
  if (!ok) return null;
  const L = Number(ok[1]) / (ok[2] ? 100 : 1);
  return oklchToHex(clamp(L), Number(ok[3]), Number(ok[4]));
}

/* ── state ─────────────────────────────────────────────────────────────── */

const DEFAULT_SWATCHES = [
  "#000000",
  "#525252",
  "#a3a3a3",
  "#ffffff",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#f43f5e",
];

export type ColorFormat = "hex" | "oklch";

export interface ColorPickerProps extends FieldStateProps {
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  swatches?: readonly string[];
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  onFormatChange?(format: ColorFormat): void;
  label?: string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  name?: string;
  id?: string;
  open?: boolean;
  onOpenChange?(open: boolean): void;
  children?: React.ReactNode;
}

interface ColorPickerContextValue {
  hex: string;
  hsv: Hsv;
  setHsv(hsv: Hsv): void;
  setHex(hex: string): void;
  format: ColorFormat;
  setFormat(format: ColorFormat): void;
  props: ColorPickerProps;
}

const ColorPickerContext = React.createContext<ColorPickerContextValue | null>(null);

function useColorPicker() {
  const context = React.useContext(ColorPickerContext);
  if (!context) throw new Error("ColorPicker parts must be inside <ColorPicker>.");
  return context;
}

function ColorPicker(props: ColorPickerProps) {
  const [hex, setHexState] = useControllableState({
    value: props.value === undefined ? undefined : (parseColor(props.value) ?? "#000000"),
    defaultValue: parseColor(props.defaultValue ?? "") ?? "#000000",
    onChange: props.onValueChange,
  });
  const [format, setFormat] = useControllableState<ColorFormat>({
    value: props.format,
    defaultValue: props.defaultFormat ?? "hex",
    onChange: props.onFormatChange,
  });
  // HSV is kept apart from the hex so the hue survives greys and black.
  const [hsv, setHsvState] = React.useState<Hsv>(() => rgbToHsv(hexToRgb(hex)));
  if (rgbToHex(hsvToRgb(hsv)) !== hex) setHsvState({ ...rgbToHsv(hexToRgb(hex)), ...keepHue(hsv, hex) });

  const context: ColorPickerContextValue = {
    hex,
    hsv,
    setHsv: (next) => {
      setHsvState(next);
      setHexState(rgbToHex(hsvToRgb(next)));
    },
    setHex: (next) => setHexState(next),
    format,
    setFormat,
    props,
  };

  return (
    <ColorPickerContext.Provider value={context}>
      <Popover open={props.open} onOpenChange={props.onOpenChange}>
        {props.children ?? (
          <>
            <ColorPickerTrigger />
            <ColorPickerContent />
          </>
        )}
      </Popover>
      {props.name ? <input type="hidden" name={props.name} disabled={props.disabled} value={hex} /> : null}
    </ColorPickerContext.Provider>
  );
}

/** A grey (no saturation) or black has no hue of its own: keep the one the user had. */
function keepHue(previous: Hsv, hex: string): Partial<Hsv> {
  const next = rgbToHsv(hexToRgb(hex));
  return next.s === 0 || next.v === 0 ? { h: previous.h } : {};
}

/* ── parts ─────────────────────────────────────────────────────────────── */

/** The field: a swatch and the value; opens the popover. */
function ColorPickerTrigger({
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { hex, props: root } = useColorPicker();
  if (asChild) {
    return (
      <PopoverTrigger asChild data-slot="color-picker-trigger" {...props}>
        {children}
      </PopoverTrigger>
    );
  }
  return (
    <PopoverTrigger
      data-slot="color-picker-trigger"
      disabled={root.disabled}
      id={root.id}
      aria-label={root.label ? `${root.label}: ${hex}` : undefined}
      aria-invalid={root["aria-invalid"]}
      aria-describedby={root["aria-describedby"]}
      data-field=""
      data-size={root.size ?? "default"}
      {...effectProps(root.effect)}
      className={cn(
        fieldTrigger,
        fieldHeight[root.size ?? "default"],
        "w-full min-w-0 justify-start",
        effectClass(root.effect),
        className,
      )}
      {...props}
    >
      <span
        data-slot="color-picker-swatch"
        className="size-4 shrink-0 rounded-[min(var(--badge-radius),0.25rem)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_20%,transparent)]"
        style={{ background: hex }}
      />
      <span className="truncate tabular-nums">{children ?? hex}</span>
    </PopoverTrigger>
  );
}

function ColorPickerContent({ className, children, ...props }: React.ComponentProps<typeof PopoverContent>) {
  const { props: root } = useColorPicker();
  return (
    <PopoverContent
      align="start"
      aria-label={root.label ?? "Choose a colour"}
      effect={root.effect}
      className={cn("p-3", className)}
      {...props}
    >
      <ColorPickerPanel>{children}</ColorPickerPanel>
    </PopoverContent>
  );
}

/** The picker's body, usable inline (without the popover). */
function ColorPickerPanel({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="color-picker-panel" className={cn("grid gap-3", className)} {...props}>
      {children ?? (
        <>
          <ColorPickerArea />
          <div className="flex items-center gap-2">
            <ColorPickerEyeDropper />
            <ColorPickerHue className="flex-1" />
          </div>
          <ColorPickerInput />
          <ColorPickerSwatches />
        </>
      )}
    </div>
  );
}

/** The width of the handle inside the element: the pointer drives its middle. */
const handleWidth = (element: HTMLElement) =>
  element.querySelector<HTMLElement>("[data-slot=color-picker-thumb]")?.offsetWidth ?? 0;

/** Pointer drag on an element, reporting the position as 0–1 fractions. `inside`: the handle never leaves the element. */
function usePointerFraction(onMove: (x: number, y: number) => void, inside = false) {
  const move = (event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const handle = inside ? handleWidth(event.currentTarget) : 0;
    onMove(
      clamp((event.clientX - rect.left - handle / 2) / (rect.width - handle)),
      clamp((event.clientY - rect.top) / rect.height),
    );
  };
  return {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus();
      move(event);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
    },
  };
}

/** The slider's own handle, with the colour set in it. */
const thumbClassName =
  "pointer-events-none absolute top-1/2 rounded-(--slider-thumb-radius) border-(length:--slider-thumb-line-width) border-(--slider-thumb-line) bg-(--slider-thumb-fill) bg-[image:var(--slider-thumb-sheen)] shadow-(--slider-thumb-shadow) -translate-x-1/2 -translate-y-1/2 [transition:scale_var(--nerve-release)_var(--nerve-ease-release)] group-active/pick:scale-(--slider-thumb-press) group-active/pick:duration-(--nerve-press) motion-reduced:group-active/pick:scale-100";

/** The colour of a handle, inset: its corner follows the handle's. */
function ThumbInk({ color, inset }: { color: string; inset: string }) {
  return (
    <span
      className={cn(
        "absolute rounded-[max(0px,calc(var(--slider-thumb-radius)-3px))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--shade)_22%,transparent)]",
        inset,
      )}
      style={{ background: color }}
    />
  );
}

/** Saturation (x) and brightness (y) for the current hue; arrows move by 1 %, Shift by 10 %. */
function ColorPickerArea({ className, ...props }: React.ComponentProps<"div">) {
  const { hsv, setHsv, hex } = useColorPicker();
  const pointer = usePointerFraction((x, y) => setHsv({ ...hsv, s: x, v: 1 - y }));
  return (
    <div
      role="slider"
      tabIndex={0}
      data-slot="color-picker-area"
      aria-label="Saturation and brightness"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(hsv.s * 100)}
      aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 0.1 : 0.01;
        const moves: Record<string, Partial<Hsv>> = {
          ArrowLeft: { s: clamp(hsv.s - step) },
          ArrowRight: { s: clamp(hsv.s + step) },
          ArrowUp: { v: clamp(hsv.v + step) },
          ArrowDown: { v: clamp(hsv.v - step) },
        };
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        setHsv({ ...hsv, ...move });
      }}
      className={cn(
        // A hairline inside its edge: white on white, the area still ends.
        "group/pick relative h-36 w-full cursor-crosshair touch-none rounded-[min(var(--field-radius),0.875rem)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--text)_10%,transparent)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      style={{
        // The hue IS the data here.
        background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
      }}
      {...pointer}
      {...props}
    >
      {/* Two axes: the handle is as wide as it is high, whatever the style's slider. */}
      <span
        data-slot="color-picker-thumb"
        className={cn(thumbClassName, "size-[clamp(1.125rem,var(--slider-thumb-h),1.375rem)]")}
        style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
      >
        <ThumbInk color={hex} inset="inset-[3px]" />
      </span>
    </div>
  );
}

/** The hue, 0–360°; arrows move by 1°, Shift by 10°. */
function ColorPickerHue({ className, ...props }: React.ComponentProps<"div">) {
  const { hsv, setHsv } = useColorPicker();
  const pointer = usePointerFraction((x) => setHsv({ ...hsv, h: x * 359.9 }), true);
  const at = hsv.h / 360;
  const left = `calc(${at * 100}% + var(--slider-thumb-w) * ${0.5 - at})`;
  return (
    <div
      role="slider"
      tabIndex={0}
      data-slot="color-picker-hue"
      aria-label="Hue"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hsv.h)}
      aria-valuetext={`${Math.round(hsv.h)} degrees`}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 10 : 1;
        const delta = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step }[event.key];
        if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          setHsv({ ...hsv, h: event.key === "Home" ? 0 : 359.9 });
        } else if (delta !== undefined) {
          event.preventDefault();
          setHsv({ ...hsv, h: clamp(hsv.h + delta, 0, 359.9) });
        }
      }}
      className={cn(
        "group/pick relative h-[max(var(--slider-track),0.5rem)] cursor-pointer touch-none rounded-(--slider-track-radius) border-(length:--slider-track-line-width) border-(--slider-track-line) bg-origin-border shadow-(--slider-track-shadow) before:absolute before:inset-x-0 before:-inset-y-2 outline-none pointer-coarse:before:-inset-y-4 focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      style={{
        backgroundImage:
          "linear-gradient(to right, hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%))",
      }}
      {...pointer}
      {...props}
    >
      {/* A cut in the spectrum around the handle, which would melt into its own hue. */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 h-full w-[calc(var(--slider-thumb-w)+4px)] -translate-x-1/2 -translate-y-1/2 rounded-(--slider-thumb-radius) bg-(--surface-overlay)"
        style={{ left }}
      />
      <span
        data-slot="color-picker-thumb"
        className={cn(thumbClassName, "h-(--slider-thumb-h) w-(--slider-thumb-w)")}
        style={{ left }}
      >
        <ThumbInk color={`hsl(${hsv.h} 100% 50%)`} inset="inset-[3px]" />
      </span>
    </div>
  );
}

function ColorPickerSwatches({
  swatches: swatchesProp,
  className,
  ...props
}: React.ComponentProps<"div"> & { swatches?: readonly string[] }) {
  const { hex, setHex, props: root } = useColorPicker();
  const swatches = swatchesProp ?? root.swatches ?? DEFAULT_SWATCHES;
  return (
    <div
      role="group"
      aria-label="Swatches"
      data-slot="color-picker-swatches"
      className={cn("grid grid-cols-[repeat(auto-fill,minmax(1.5rem,1fr))] gap-1.5", className)}
      {...props}
    >
      {swatches.map((swatch) => {
        const value = parseColor(swatch);
        if (!value) return null;
        return (
          <button
            key={swatch}
            type="button"
            data-slot="color-picker-swatch"
            aria-label={value}
            aria-pressed={value === hex}
            onClick={() => setHex(value)}
            className="relative aspect-square cursor-pointer rounded-(--badge-radius) shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--text)_14%,transparent)] outline-none press after:absolute after:-inset-[3px] after:rounded-[calc(var(--badge-radius)+3px)] after:border-2 after:border-foreground after:opacity-0 after:transition-opacity after:duration-fast hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:scale-[0.82] aria-pressed:after:opacity-100 motion-reduced:hover:scale-100"
            style={{ background: value }}
          />
        );
      })}
    </div>
  );
}

/** The value as text, hex or OKLCH (the button switches); typing either commits on Enter or blur. */
function ColorPickerInput({ className, ...props }: React.ComponentProps<"input">) {
  const { hex, setHex, format, setFormat } = useColorPicker();
  const shown = format === "oklch" ? formatOklch(hex) : hex;
  const [draft, setDraft] = React.useState(shown);
  const [invalid, setInvalid] = React.useState(false);
  const [synced, setSynced] = React.useState(shown);
  if (synced !== shown) {
    setSynced(shown);
    setDraft(shown);
    setInvalid(false);
  }
  const commit = () => {
    const parsed = parseColor(draft);
    if (parsed) setHex(parsed);
    else setInvalid(true);
  };
  return (
    <div data-slot="color-picker-input" className={cn("flex gap-1.5", className)}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-16 shrink-0 text-xs uppercase"
        aria-label={`Format: ${format}. Switch`}
        onClick={() => setFormat(format === "hex" ? "oklch" : "hex")}
      >
        {format}
      </Button>
      <Input
        aria-label={format === "oklch" ? "OKLCH value" : "Hex value"}
        aria-invalid={invalid || undefined}
        spellCheck={false}
        autoComplete="off"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
        size="sm"
        className="min-w-0 tabular-nums"
        {...props}
      />
    </div>
  );
}

type EyeDropperWindow = Window & { EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> } };

/** Picks a colour from the screen; renders nothing where the browser has no EyeDropper API. */
function ColorPickerEyeDropper({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const { setHex } = useColorPicker();
  const [supported, setSupported] = React.useState(false);
  React.useEffect(() => setSupported(typeof window !== "undefined" && "EyeDropper" in window), []);
  if (!supported) return null;
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label="Pick a colour from the screen"
      onClick={async () => {
        const Dropper = (window as EyeDropperWindow).EyeDropper;
        if (!Dropper) return;
        try {
          const { sRGBHex } = await new Dropper().open();
          const parsed = parseColor(sRGBHex);
          if (parsed) setHex(parsed);
        } catch {
          // Cancelled with Escape: nothing to do.
        }
      }}
      className={cn("shrink-0", className)}
      {...props}
    >
      {children ?? <Pipette aria-hidden />}
    </Button>
  );
}

export {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerEyeDropper,
  ColorPickerHue,
  ColorPickerInput,
  ColorPickerPanel,
  ColorPickerSwatches,
  ColorPickerTrigger,
  hexToOklch,
  oklchToHex,
  parseColor,
  useColorPicker,
};
