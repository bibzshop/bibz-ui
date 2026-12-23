import { motion } from "motion/react";
import { useRef } from "react";

import { DUNES, LAKE } from "@/registry/base/demos/shared/photos";
import { Pause, SkipBack, SkipForward } from "@/registry/core/lib/icons";
import { ThemeScope } from "@/registry/core/lib/theme-provider";
import { LiquidGlass } from "@/registry/fx/ui/liquid-glass";

const ACTIONS = [
  { label: "Previous", icon: SkipBack },
  { label: "Pause", icon: Pause },
  { label: "Next", icon: SkipForward },
] as const;

/** A lock screen: pick the glass up and slide it over the hour. */
export default function LiquidGlassDemo() {
  const room = useRef<HTMLDivElement>(null);
  return (
    <ThemeScope theme={{ mode: "dark" }} className="h-full min-h-[inherit] bg-transparent">
      <div
        ref={room}
        className="relative flex h-full min-h-[inherit] flex-col items-center justify-center gap-6 overflow-hidden"
      >
        <img src={LAKE} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
        <div className="relative text-center select-none">
          <p className="text-lg">Tuesday 14 October</p>
          <p className="text-[clamp(5rem,22vw,11rem)] leading-none tabular-nums type-display">7:42</p>
        </div>
        <motion.div
          drag
          dragConstraints={room}
          dragElastic={0.08}
          dragTransition={{ power: 0.2, timeConstant: 180 }}
          whileDrag={{ scale: 1.04 }}
          className="relative cursor-grab touch-none active:cursor-grabbing"
        >
          <LiquidGlass
            radius={38}
            refraction={70}
            bezel={0.42}
            frost={1}
            className="flex h-19 items-center gap-1 px-4 select-none"
          >
            {ACTIONS.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                className="flex size-12 items-center justify-center rounded-full press outline-none hover:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon className="size-6 fill-current" />
              </button>
            ))}
          </LiquidGlass>
        </motion.div>
      </div>
    </ThemeScope>
  );
}

export const layout = "fullscreen";

function Plate({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-(--card-radius)">
      <img src={DUNES} alt="" className="absolute inset-0 size-full object-cover" />
      {children}
    </div>
  );
}

export const variants = {
  "A magnifying drop": () => (
    <Plate>
      <LiquidGlass radius={80} refraction={110} bezel={0.5} frost={0} className="size-40" />
    </Plate>
  ),
  "A frosted sheet": () => (
    <Plate>
      <LiquidGlass radius={24} refraction={40} frost={9} className="max-w-64 p-5">
        <p className="text-lg type-display">Wind from the west</p>
        <p className="mt-1 text-sm">The ridge moves two metres tonight.</p>
      </LiquidGlass>
    </Plate>
  ),
};

export const props = [
  { name: "radius", type: "number", default: "16", description: "Corner radius of the pane, px." },
  { name: "refraction", type: "number", default: "36", description: "Refraction depth at the rim, px." },
  { name: "bezel", type: "number", default: "0.22", description: "Rim width, share of the shorter side." },
  { name: "frost", type: "number", default: "3", description: "Blur behind the refraction, px." },
  { name: "gain", type: "number", default: "1", description: "Multiplies refraction (≤2.5×) and frost (≤2×)." },
];
