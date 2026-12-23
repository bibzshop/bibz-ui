import * as React from "react";

import { FieldLabel } from "@/registry/base/ui/field";
import { Slider } from "@/registry/base/ui/slider";
import { Volume1, Volume2 } from "@/registry/core/lib/icons";

/** The name on one side, what it is worth on the other. */
function Row({ id, label, value, children }: React.PropsWithChildren<{ id: string; label: string; value: string }>) {
  return (
    <div className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel id={id}>{label}</FieldLabel>
        <span className="text-[0.8125rem] leading-5 text-muted-foreground tabular-nums">{value}</span>
      </div>
      {children}
    </div>
  );
}

export default function SliderDemo() {
  const [quality, setQuality] = React.useState([72]);
  const [price, setPrice] = React.useState([80, 240]);
  return (
    <div className="grid w-full max-w-sm gap-8">
      <Row id="slider-quality" label="Export quality" value={`${quality[0]}%`}>
        <Slider value={quality} onValueChange={setQuality} max={100} step={1} aria-labelledby="slider-quality" />
      </Row>
      <Row id="slider-price" label="Price per night" value={`$${price[0]} to $${price[1]}`}>
        <Slider
          value={price}
          onValueChange={setPrice}
          min={0}
          max={400}
          step={10}
          formatValue={(v) => `$${v}`}
          aria-labelledby="slider-price"
          thumbLabels={["Lowest price", "Highest price"]}
        />
      </Row>
    </div>
  );
}

const BANDS = [
  { hz: "60", gain: [4] },
  { hz: "250", gain: [1] },
  { hz: "1k", gain: [-3] },
  { hz: "4k", gain: [2] },
  { hz: "12k", gain: [6] },
];

const EFFECT_SLIDERS = [
  { effect: "dot", label: "Dot matrix track", value: [68] },
  { effect: "glass", label: "Glass", value: [54] },
  { effect: "afterglow", label: "Afterglow", value: [78] },
] as const;

export const variants = {
  Vertical: () => (
    <div role="group" aria-label="Equalizer" className="flex gap-7">
      {BANDS.map((band) => (
        <div key={band.hz} className="flex w-6 flex-col items-center gap-3">
          <Slider
            orientation="vertical"
            className="h-44"
            defaultValue={band.gain}
            min={-12}
            max={12}
            step={1}
            showValue="hover"
            formatValue={(v) => `${v > 0 ? "+" : ""}${v} dB`}
            aria-label={`${band.hz} Hz`}
          />
          <span className="text-xs text-muted-foreground tabular-nums">{band.hz}</span>
        </div>
      ))}
    </div>
  ),
  "Value bubble": () => (
    <div className="grid w-72 gap-12 pt-6">
      <Slider defaultValue={[64]} showValue="always" formatValue={(v) => `${v}%`} aria-label="Opacity" />
      <Slider
        defaultValue={[25, 75]}
        step={5}
        showValue="always"
        formatValue={(v) => `$${v}`}
        aria-label="Price range"
        thumbLabels={["Lowest price", "Highest price"]}
      />
    </div>
  ),
  "Between icons": () => (
    <div className="flex w-72 items-center gap-3 text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0">
      <Volume1 aria-hidden />
      <Slider defaultValue={[35]} showValue="hover" formatValue={(v) => `${v}%`} aria-label="Volume" />
      <Volume2 aria-hidden />
    </div>
  ),
  Effects: () => (
    <div className="w-full max-w-md rounded-(--card-radius) border border-line bg-surface-sunken/70 p-6">
      <div className="grid gap-5">
        {EFFECT_SLIDERS.map((item) => (
          <div key={item.effect} className="grid gap-2">
            <span className="text-xs text-muted-foreground">{item.label}</span>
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
