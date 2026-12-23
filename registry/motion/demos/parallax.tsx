import * as React from "react";

import { DUNES, LAKE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Picture } from "@/registry/base/ui/picture";
import { ThemeScope } from "@/registry/core/lib/theme-provider";
import { Parallax } from "@/registry/motion/ui/parallax";

const SHOTS = [
  { src: DUNES, title: "Erg Chebbi", offset: 20, ratio: "4 / 5" },
  { src: STAIRS, title: "Kolumba", offset: 150, ratio: "3 / 4" },
] as const;

export default function ParallaxDemo() {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <section
      ref={scroller}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
      tabIndex={0}
      aria-label="Three places, a photo essay"
      className="absolute inset-0 overflow-x-hidden overflow-y-auto bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      {/* The picture barely moves, the title goes faster than the page: the lake seems far behind it. */}
      <div className="relative h-[36rem] overflow-hidden">
        <Parallax container={scroller} offset={-300} className="absolute inset-x-0 -top-10 -bottom-40">
          <Picture src={LAKE} alt="A lake at first light" ratio="auto" radius="none" className="h-full" />
        </Parallax>
        <Parallax container={scroller} offset={170} className="absolute inset-x-0 top-24 px-6 text-center">
          <ThemeScope theme={{ mode: "dark" }} className="bg-transparent">
            <h3 className="text-6xl type-display sm:text-8xl">Halden</h3>
            <p className="mt-3">Six days without a road</p>
          </ThemeScope>
        </Parallax>
      </div>
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-5 px-6 pt-20 pb-40 sm:gap-8">
        {SHOTS.map(({ src, title, offset, ratio }) => (
          <Parallax key={title} container={scroller} offset={offset}>
            <figure>
              <Picture src={src} alt={title} ratio={ratio} />
              <figcaption className="mt-3 text-sm text-muted-foreground">{title}</figcaption>
            </figure>
          </Parallax>
        ))}
      </div>
    </section>
  );
}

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
