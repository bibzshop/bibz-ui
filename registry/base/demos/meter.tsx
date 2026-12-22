import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/registry/base/ui/meter";

export default function MeterDemo() {
  return (
    <div className="w-80 max-w-full rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow) surface-raised">
      <Meter value={72} max={128} locale="en-US" format={{ style: "unit", unit: "gigabyte" }}>
        <MeterLabel>Storage</MeterLabel>
        <MeterValue>{(formatted) => `${formatted} of 128 GB`}</MeterValue>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </div>
  );
}

const reading = (label: string, value: number, tone: "success" | "warning" | "destructive") => (
  <Meter value={value} tone={tone} locale="en-US">
    <MeterLabel>{label}</MeterLabel>
    <MeterValue />
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </Meter>
);

export const variants = {
  Tones: () => (
    <div className="flex w-72 flex-col gap-4">
      {reading("Battery", 82, "success")}
      {reading("CPU", 64, "warning")}
      {reading("Memory", 93, "destructive")}
    </div>
  ),
  Sizes: () => (
    <div className="flex w-72 flex-col gap-4">
      <Meter value={30} size="sm" aria-label="Small" />
      <Meter value={50} size="md" aria-label="Medium" />
      <Meter value={70} size="lg" aria-label="Large" />
    </div>
  ),
  "Custom format": () => (
    <Meter
      value={18}
      max={25}
      format={(seats) => `${seats} of 25 seats`}
      getValueLabel={(seats, { percent }) => `${seats} of 25 seats taken, ${Math.round(percent)}%`}
      className="w-72"
    >
      <MeterLabel>Seats</MeterLabel>
      <MeterValue />
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  ),
  Currency: () => (
    <Meter
      value={1840}
      max={2500}
      locale="en-US"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      className="w-72"
    >
      <MeterLabel>Monthly budget</MeterLabel>
      <MeterValue />
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  ),
};

export const props = [
  { name: "value", type: "number", description: "The reading, between `min` and `max` (clamped for the bar)." },
  { name: "min / max", type: "number", default: "0 / 100", description: "The range." },
  {
    name: "format",
    type: "Intl.NumberFormatOptions | (value) => string",
    default: "percent",
    description: "How the value reads; a percent style shows the position between min and max.",
  },
  { name: "locale", type: "string", description: "Locale of the formatted value." },
  {
    name: "getValueLabel",
    type: "(value, { formatted, percent, min, max }) => string",
    description: "What screen readers announce, when the visible value says too little.",
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Bar thickness." },
  {
    name: "tone",
    type: '"default" | "success" | "warning" | "destructive" | "info"',
    default: '"default"',
    description: "Semantic color.",
  },
  { name: "effect", type: "EffectProp", description: "Material surface effect modifier." },
];

export const layout = "center";
