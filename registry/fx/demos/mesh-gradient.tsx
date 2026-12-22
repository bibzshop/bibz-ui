import { Button } from "@/registry/base/ui/button";
import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";

const FRAME = "relative h-48 overflow-hidden rounded-(--card-radius) border border-line";

export default function MeshGradientDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] items-center justify-center p-4">
      <MeshGradient opacity={0.85} />
      <div className="relative w-full max-w-sm rounded-(--card-radius) border border-line bg-surface-raised p-6 shadow-(--card-shadow)">
        <h3 className="text-xl font-semibold type-display">You’re invited to Northwind</h3>
        <p className="mt-1.5 text-sm text-pretty text-muted-foreground">
          Mara Olsen added you to the Design workspace. 12 people are already there.
        </p>
        <Button className="mt-5 w-full">Accept invitation</Button>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "One hue": () => (
    <div className={FRAME}>
      <MeshGradient hue={250} opacity={0.8} />
    </div>
  ),
  Fast: () => (
    <div className={FRAME}>
      <MeshGradient period={8} opacity={0.8} />
    </div>
  ),
  "Soft wash": () => (
    <div className={FRAME}>
      <MeshGradient shape="soft" opacity={0.6} />
    </div>
  ),
  Still: () => (
    <div className={FRAME}>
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
