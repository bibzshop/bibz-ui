import { Ascii } from "@/registry/fx/ui/ascii";

export default function AsciiDemo() {
  return (
    <div className="relative flex h-full items-center justify-center p-8">
      <Ascii cellSize={12} wave={0.6} opacity={0.8} />
      <div className="relative rounded-(--card-radius) border border-line bg-surface-raised px-6 py-4 text-center shadow-(--card-shadow)">
        <div className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">text mode</div>
        <div className="mt-1 text-2xl font-semibold type-display">Glyphs as a texture</div>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Dense ramp": () => (
    <div className="h-48">
      <Ascii cellSize={9} ramp=" .'`^,:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$" opacity={0.7} />
    </div>
  ),
  "Big blocks": () => (
    <div className="h-48">
      <Ascii cellSize={22} ramp=" ░▒▓█" wave={0.9} opacity={0.6} />
    </div>
  ),
  "Persona hue": () => (
    <div className="h-48">
      <Ascii hue={250} cellSize={14} opacity={0.8} />
    </div>
  ),
  "Soft mask": () => (
    <div className="h-48">
      <Ascii shape="soft" cellSize={12} opacity={0.9} />
    </div>
  ),
};

export const props = [
  { name: "cellSize", type: "number", default: "12", description: "CSS pixels per character cell (6 minimum)." },
  { name: "ramp", type: "string", default: '" .:-=+*#%@"', description: "Glyphs, darkest to brightest." },
  { name: "src", type: "string", description: "Artwork whose luminance picks the glyphs." },
  { name: "wave", type: "number", default: "0", description: "Travelling swell, 0–1." },
  { name: "fps", type: "number", default: "8" },
  { name: "hue", type: "number", description: "OKLCH hue; omitted, --fx-ink or the accent." },
  { name: "opacity", type: "number", default: "0.6", description: "Opacity at texture 1, × --texture-gain × gain." },
  { name: "gain", type: "number", default: "1" },
  { name: "shape", type: "EffectShape", default: '"full"' },
];
