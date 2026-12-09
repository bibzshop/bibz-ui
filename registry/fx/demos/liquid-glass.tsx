import { LiquidGlass } from "@/registry/fx/ui/liquid-glass";
import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";

/** Something busy to refract: stripes in the palette and a big word. */
function Backdrop() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <MeshGradient opacity={0.9} period={20} />
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: "repeating-linear-gradient(115deg, var(--foreground) 0 2px, transparent 2px 22px)",
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-[clamp(4rem,18vw,9rem)] leading-none font-black tracking-tighter text-foreground/80 select-none type-display">
        GLASS
      </div>
    </div>
  );
}

export default function LiquidGlassDemo() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-5 p-4 sm:flex-row sm:gap-6 sm:p-8">
      <Backdrop />
      <LiquidGlass radius={28} className="flex h-44 w-full max-w-72 flex-col justify-end p-5">
        <div className="text-sm font-medium">Liquid glass</div>
        <div className="text-xs text-muted-foreground">The rim bends what is behind it.</div>
      </LiquidGlass>
      <LiquidGlass radius={999} refraction={60} className="size-28 shrink-0 sm:size-36" />
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Deep rim": () => (
    <div className="relative flex h-56 items-center justify-center">
      <Backdrop />
      <LiquidGlass radius={24} refraction={80} bezel={0.35} className="h-32 w-56" />
    </div>
  ),
  Frosted: () => (
    <div className="relative flex h-56 items-center justify-center">
      <Backdrop />
      <LiquidGlass radius={16} frost={10} refraction={20} className="h-32 w-56" />
    </div>
  ),
};

export const props = [
  { name: "radius", type: "number", default: "16", description: "Corner radius of the pane, px." },
  { name: "refraction", type: "number", default: "36", description: "Refraction depth at the rim, px." },
  { name: "bezel", type: "number", default: "0.22", description: "Rim width, share of the shorter side." },
  { name: "frost", type: "number", default: "3", description: "Blur behind the refraction, px." },
  { name: "gain", type: "number", default: "1", description: "Multiplies refraction (≤2.5×) and frost (≤2×)." },
];
