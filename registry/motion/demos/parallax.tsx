import * as React from "react";

import { Parallax } from "@/registry/motion/ui/parallax";

function Scene({ children }: { children: (scroller: React.RefObject<HTMLDivElement | null>) => React.ReactNode }) {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <div ref={scroller} className="h-96 w-full overflow-auto rounded-(--card-radius) border border-line">
      <div className="flex h-56 items-end justify-center pb-4 text-sm text-muted-foreground">Scroll ↓</div>
      {children(scroller)}
      <div className="h-72" />
    </div>
  );
}

export default function ParallaxDemo() {
  return (
    <Scene>
      {(scroller) => (
        <div className="relative mx-auto flex h-72 max-w-md items-center justify-center">
          <Parallax
            container={scroller}
            offset={-160}
            className="absolute left-4 top-4 size-28 rounded-full bg-primary/25"
          />
          <Parallax
            container={scroller}
            offset={220}
            rotate={30}
            className="absolute bottom-6 right-6 size-20 rounded-(--radius) bg-primary/60"
          />
          <Parallax container={scroller} offset={60}>
            <h3 className="text-4xl font-semibold tracking-tight text-foreground">Depth</h3>
          </Parallax>
        </div>
      )}
    </Scene>
  );
}

export const variants = {
  "Locked to the scroll": () => (
    <Scene>
      {(scroller) => (
        <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
          {[-120, 0, 120].map((o) => (
            <Parallax key={o} container={scroller} offset={o} smooth={0}>
              <div className="h-40 rounded-(--card-radius) bg-muted" />
            </Parallax>
          ))}
        </div>
      )}
    </Scene>
  ),
};

export const props = [
  {
    name: "offset",
    type: "number",
    default: "80",
    description: "px of drift across the whole crossing; negative reverses.",
  },
  { name: "rotate", type: "number", default: "0", description: "Degrees of extra drift." },
  { name: "scale", type: "number", default: "0", description: "Extra scale drift (0.2 = ±10%)." },
  { name: "container", type: "string | HTMLElement | RefObject", description: "The scroller. Default: the page." },
  { name: "smooth", type: "number", default: "0.4", description: "0 locks to the scroll; closer to 1 lags more." },
  { name: "asChild", type: "boolean", default: "false" },
];

export const layout = "padded";
