import { Play, SkipBack, SkipForward } from "@/registry/core/lib/icons";
import { LiquidGlass } from "@/registry/fx/ui/liquid-glass";
import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";

/** Something to refract: the palette, a dot grid and a line of large type. */
function Backdrop({ children }: { children: string }) {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <MeshGradient opacity={0.9} period={24} />
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage: "radial-gradient(circle at center, var(--foreground) 0 1.5px, transparent 2px)",
          backgroundSize: "16px 16px",
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-[clamp(4.5rem,20vw,13rem)] leading-none font-semibold tracking-tighter text-foreground tabular-nums select-none type-display">
        {children}
      </div>
    </div>
  );
}

const ACTIONS = [
  { label: "Previous", icon: SkipBack },
  { label: "Play", icon: Play },
  { label: "Next", icon: SkipForward },
] as const;

export default function LiquidGlassDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] items-center justify-center overflow-hidden p-4">
      <Backdrop>18:42</Backdrop>
      <LiquidGlass
        radius={36}
        refraction={64}
        bezel={0.4}
        frost={2}
        className="mt-52 flex h-18 items-center gap-2 px-3"
      >
        {ACTIONS.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            className="flex size-12 items-center justify-center rounded-full text-foreground press transition-colors outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon className="size-5" />
          </button>
        ))}
      </LiquidGlass>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Deep rim": () => (
    <div className="relative flex h-56 items-center justify-center overflow-hidden rounded-(--card-radius) border border-line">
      <Backdrop>Aa</Backdrop>
      <LiquidGlass radius={24} refraction={80} bezel={0.35} className="h-32 w-56" />
    </div>
  ),
  Frosted: () => (
    <div className="relative flex h-56 items-center justify-center overflow-hidden rounded-(--card-radius) border border-line">
      <Backdrop>Aa</Backdrop>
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
