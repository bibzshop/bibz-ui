import { Label } from "@/registry/base/ui/label";
import { Slider } from "@/registry/base/ui/slider";

export default function SliderDemo() {
  return (
    <div className="grid w-full max-w-sm gap-8 pt-6">
      <div className="grid gap-3">
        <Label id="slider-volume">Volume</Label>
        <Slider
          defaultValue={[50]}
          max={100}
          step={1}
          showValue="hover"
          formatValue={(v) => `${v}%`}
          aria-labelledby="slider-volume"
        />
      </div>
      <div className="grid gap-3">
        <Label id="slider-price">Price range</Label>
        <Slider
          className="mt-7"
          defaultValue={[40, 180]}
          min={0}
          max={400}
          step={10}
          showValue="always"
          formatValue={(v) => `$${v}`}
          aria-labelledby="slider-price"
          thumbLabels={["Lowest price", "Highest price"]}
        />
      </div>
    </div>
  );
}

const EFFECT_SLIDERS = [
  { effect: "dot", label: "Dot matrix track", value: [68] },
  { effect: "glass", label: "Glass", value: [54] },
  { effect: "afterglow", label: "Afterglow", value: [78] },
] as const;

export const variants = {
  "Value Pill": () => (
    <div className="grid w-72 gap-8 pt-6">
      <div className="grid gap-2">
        <Label>Always visible</Label>
        <Slider
          defaultValue={[64]}
          max={100}
          step={1}
          showValue="always"
          formatValue={(v) => `${v}%`}
          aria-label="Opacity"
        />
      </div>
      <div className="grid gap-2">
        <Label>Hover or drag</Label>
        <Slider
          defaultValue={[35]}
          max={100}
          step={1}
          showValue="hover"
          formatValue={(v) => `${v} dB`}
          aria-label="Gain"
        />
      </div>
    </div>
  ),
  Range: () => (
    <div className="w-72 pt-6">
      <Slider
        defaultValue={[25, 75]}
        max={100}
        step={5}
        showValue="always"
        formatValue={(v) => `$${v}`}
        aria-label="Price range"
        thumbLabels={["Lowest price", "Highest price"]}
      />
    </div>
  ),
  Effects: () => (
    <div className="w-full max-w-md rounded-(--card-radius) border border-line bg-surface-sunken/70 p-6">
      <div className="grid gap-5">
        {EFFECT_SLIDERS.map((item) => (
          <div key={item.effect} className="grid gap-2">
            <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
            <Slider
              effect={item.effect}
              defaultValue={[...item.value]}
              showValue="hover"
              formatValue={(v) => `${v}%`}
              aria-label={item.label}
            />
          </div>
        ))}
      </div>
    </div>
  ),
  Disabled: () => <Slider defaultValue={[40]} disabled className="w-72" aria-label="Locked setting" />,
};

export const props = [
  {
    name: "value / defaultValue",
    type: "number[]",
    default: "[min, max]",
    description: "Controlled or initial array of thumb values (one for single, two for range).",
  },
  {
    name: "min / max / step",
    type: "number",
    default: "0 / 100 / 1",
    description: "Numeric range and increment step.",
  },
  {
    name: "showValue",
    type: 'boolean | "hover" | "always"',
    default: "false",
    description: "Displays an animated floating value pill above the thumb.",
  },
  {
    name: "formatValue",
    type: "(value: number) => ReactNode",
    description: "Formats the value in the bubble and for screen readers.",
  },
  {
    name: "thumbLabels",
    type: "readonly string[]",
    description: 'One name per thumb of a range; "Minimum" and "Maximum" by default.',
  },
  {
    name: "effect",
    type: '"none" | "dot" | "glass" | "afterglow"',
    default: '"none"',
    description: "Optional track and lighting modifier (`dot` renders a dotted matrix track).",
  },
  {
    name: "thumbProps",
    type: "SliderThumbProps",
    description: "Additional props forwarded to each slider thumb.",
  },
];
