import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { CopyButton } from "@/registry/base/ui/copy-button";
import { Ascii, type AsciiProps } from "@/registry/fx/ui/ascii";

const COMMAND = "npx relay join atlas-7";

function Plate(ascii: AsciiProps) {
  return (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line bg-surface-page">
      <Ascii opacity={1} interactive {...ascii} />
    </div>
  );
}

export default function AsciiDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] flex-col justify-end overflow-hidden">
      <Ascii field="swirl" cellSize={13} opacity={1} interactive className="bottom-28" />
      <div className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-line bg-surface-page p-6">
        <h3 className="text-3xl type-display">One terminal, everyone in it</h3>
        <div className="flex items-center gap-1 rounded-(--field-radius) border border-line bg-surface-input py-1 pr-1 pl-3">
          <code className="font-mono text-sm">{COMMAND}</code>
          <CopyButton value={COMMAND} />
        </div>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "A lit sphere": () => <Plate field="sphere" cellSize={10} ramp=" .,:;ox%#@" />,
  "A portrait, typed": () => (
    <div className="mx-auto max-w-56">
      <Plate src={PEOPLE.camille} cellSize={7} ramp=" .:-=+*#%@" />
    </div>
  ),
  Blocks: () => <Plate field="waves" cellSize={16} ramp=" ░▒▓█" />,
  Binary: () => <Plate field="ripple" cellSize={12} ramp="  .01" hue={150} />,
};

export const props = [
  { name: "cellSize", type: "number", default: "12", description: "Height of a character in CSS pixels (6 minimum)." },
  { name: "ramp", type: "string", default: '" .:-=+*#%@"', description: "Glyphs, darkest to brightest." },
  { name: "src", type: "string", description: "A picture to type out; without one, `field` plays." },
  {
    name: "field",
    type: '"silk" | "waves" | "ripple" | "swirl" | "sphere"',
    default: '"silk"',
    description: "What moves when there is no `src`.",
  },
  { name: "interactive", type: "boolean", default: "false", description: "The field answers the pointer." },
  { name: "wave", type: "number", default: "0", description: "Travelling swell, 0–1." },
  { name: "fps", type: "number", default: "12" },
  { name: "hue", type: "number", description: "OKLCH hue; omitted, --fx-ink or the accent." },
  { name: "opacity", type: "number", default: "0.6", description: "Opacity at texture 1, × --texture-gain × gain." },
  { name: "gain", type: "number", default: "1" },
  { name: "shape", type: "EffectShape", default: '"full"' },
];
