import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";

export default function MeshGradientDemo() {
  return (
    <div className="relative flex h-full flex-col justify-end p-10">
      <MeshGradient opacity={0.85} />
      <div className="relative max-w-md">
        <h3 className="text-4xl font-semibold type-display">Made of your palette</h3>
        <p className="mt-2 text-muted-foreground">
          Five pools from the accent and the chart ramp, drifting on a layer larger than the box. Pure CSS.
        </p>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "One hue": () => (
    <div className="h-48">
      <MeshGradient hue={250} opacity={0.8} />
    </div>
  ),
  Fast: () => (
    <div className="h-48">
      <MeshGradient period={8} opacity={0.8} />
    </div>
  ),
  "Soft wash": () => (
    <div className="h-48">
      <MeshGradient shape="soft" opacity={0.6} />
    </div>
  ),
  Still: () => (
    <div className="h-48">
      <MeshGradient period={0} hue={150} opacity={0.7} />
    </div>
  ),
};

export const props = [
  { name: "hue", type: "number", description: "OKLCH hue fanned ±32°/±64°; omitted, the palette." },
  { name: "period", type: "number", default: "48", description: "Seconds per drift cycle; 0 holds still." },
  { name: "opacity", type: "number", default: "0.7", description: "Opacity at texture 1, × --texture-gain × gain." },
  { name: "gain", type: "number", default: "1" },
  { name: "shape", type: "EffectShape", default: '"full"' },
];
