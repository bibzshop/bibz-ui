import * as React from "react";

import { Parallax } from "@/registry/motion/ui/parallax";

import { Scenery } from "./shared/scenery";

const SHOTS = ["Reine, 6:10 am", "The road to Å", "Kvalvika beach", "Last light, Henningsvær"];

function Scene({ children }: { children: (scroller: React.RefObject<HTMLDivElement | null>) => React.ReactNode }) {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <section
      ref={scroller}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
      tabIndex={0}
      aria-label="Scroll area"
      className="h-96 w-full overflow-auto rounded-(--card-radius) border border-line"
    >
      <div className="flex h-56 items-end justify-center pb-4 text-sm text-muted-foreground">Scroll ↓</div>
      {children(scroller)}
      <div className="h-72" />
    </section>
  );
}

export default function ParallaxDemo() {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <section
      ref={scroller}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
      tabIndex={0}
      aria-label="Lofoten, a photo essay"
      className="absolute inset-0 overflow-auto bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <div className="relative h-[34rem] min-h-full overflow-hidden">
        <Parallax container={scroller} offset={-260} className="absolute -inset-y-36 inset-x-0">
          <Scenery />
        </Parallax>
        <Parallax container={scroller} offset={-90} className="absolute inset-x-0 top-24 px-6 text-center">
          <h3 className="text-5xl font-semibold tracking-tight type-display sm:text-7xl">Lofoten</h3>
          <p className="mt-2 text-foreground">Six days above the Arctic Circle</p>
        </Parallax>
      </div>
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4 px-4 py-16 sm:gap-6">
        {SHOTS.map((shot, i) => (
          <Parallax key={shot} container={scroller} offset={i % 2 ? 90 : 20}>
            <figure>
              <div className="aspect-4/5 overflow-hidden rounded-(--card-radius) border border-line">
                <Scenery style={{ scale: 1.2 + i * 0.35 }} />
              </div>
              <figcaption className="mt-2 text-sm text-muted-foreground">{shot}</figcaption>
            </figure>
          </Parallax>
        ))}
      </div>
    </section>
  );
}

export const variants = {
  "Locked to the scroll": () => (
    <Scene>
      {(scroller) => (
        <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
          {[-120, 0, 120].map((o) => (
            <Parallax key={o} container={scroller} offset={o} smooth={0}>
              <div className="h-40 overflow-hidden rounded-(--card-radius)">
                <Scenery />
              </div>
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

export const layout = "fullscreen";
