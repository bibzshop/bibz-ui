import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import { MeshGradient, type MeshGradientProps } from "@/registry/fx/ui/mesh-gradient";

function Plate(mesh: MeshGradientProps) {
  return (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line bg-surface-page">
      <MeshGradient opacity={1} {...mesh} />
    </div>
  );
}

export default function MeshGradientDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] items-center justify-center p-4">
      <MeshGradient opacity={1} period={30} />
      <div className="relative w-full max-w-xs rounded-(--card-radius) border border-line bg-surface-raised p-6 text-center shadow-(--card-shadow)">
        <Avatar className="mx-auto size-16">
          <AvatarImage src={PEOPLE.ines} alt="" />
          <AvatarFallback>IC</AvatarFallback>
        </Avatar>
        <h3 className="mt-4 text-2xl text-balance type-display">Ines saved you a seat</h3>
        <p className="mt-2 text-sm text-pretty text-muted-foreground">Supper on the roof, Friday at eight.</p>
        <Button className="mt-6 w-full">I’ll be there</Button>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "One hue": () => <Plate hue={250} />,
  "Your colours": () => <Plate colors={["var(--chart-1)", "var(--chart-4)", "var(--background)", "var(--chart-5)"]} />,
  "In a hurry": () => <Plate period={8} />,
  "A wash behind text": () => <Plate shape="soft" opacity={0.6} />,
};

export const props = [
  { name: "hue", type: "number", description: "OKLCH hue and its close neighbours; omitted, the palette." },
  { name: "colors", type: "string[]", description: "Two to six CSS colours in place of the palette's." },
  { name: "period", type: "number", default: "48", description: "Seconds per drift cycle; 0 holds still." },
  { name: "opacity", type: "number", default: "0.7", description: "Opacity at texture 1, × --texture-gain × gain." },
  { name: "gain", type: "number", default: "1" },
  { name: "shape", type: "EffectShape", default: '"full"' },
];
