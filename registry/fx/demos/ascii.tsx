import { Ascii } from "@/registry/fx/ui/ascii";

const FRAME = "relative h-48 overflow-hidden rounded-(--card-radius) border border-line";

export default function AsciiDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] flex-col items-center justify-center p-6 text-center">
      <Ascii cellSize={11} wave={0.6} opacity={0.85} shape="edges" />
      <div className="relative max-w-60 sm:max-w-md">
        <h3 className="text-3xl font-semibold text-balance type-display sm:text-4xl">The terminal, for teams</h3>
        <p className="mt-3 text-pretty text-muted-foreground">
          Share a session, replay it, and pick up where they left off.
        </p>
        <code className="mt-6 inline-block rounded-(--button-radius) border border-line bg-surface-raised px-3 py-2 font-mono text-sm">
          npx relay join atlas-7
        </code>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Dense ramp": () => (
    <div className={FRAME}>
      <Ascii cellSize={9} ramp=" .'`^,:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$" opacity={0.7} />
    </div>
  ),
  "Big blocks": () => (
    <div className={FRAME}>
      <Ascii cellSize={22} ramp=" ░▒▓█" wave={0.9} opacity={0.6} />
    </div>
  ),
  Hue: () => (
    <div className={FRAME}>
      <Ascii hue={250} cellSize={14} opacity={0.8} />
    </div>
  ),
  "Soft mask": () => (
    <div className={FRAME}>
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
