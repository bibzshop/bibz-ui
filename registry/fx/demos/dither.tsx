import { LAKE, PEOPLE } from "@/registry/base/demos/shared/photos";
import { Button } from "@/registry/base/ui/button";
import { ArrowRight } from "@/registry/core/lib/icons";
import { Dither, type DitherProps } from "@/registry/fx/ui/dither";

/** One plate: the screen fills it, nothing else speaks. */
function Plate(dither: DitherProps) {
  return (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line bg-surface-page">
      <Dither opacity={1} interactive {...dither} />
    </div>
  );
}

export default function DitherDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] overflow-hidden p-6 sm:items-center sm:p-12">
      <Dither
        field="sphere"
        mode="dot"
        cellSize={6}
        strength={0.5}
        wave={0}
        opacity={1}
        interactive
        className="max-sm:top-[38%] sm:left-[40%]"
      />
      <div className="relative max-w-sm">
        <h3 className="text-4xl text-balance type-display sm:text-5xl">Night side, day side</h3>
        <p className="mt-4 max-w-xs text-pretty text-muted-foreground">
          Orbit wakes your team when the sun is up where they are, and never before.
        </p>
        <Button size="lg" className="mt-7">
          See who is awake
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  Dots: () => <Plate mode="dot" cellSize={5} />,
  Halftone: () => <Plate mode="halftone" field="waves" cellSize={6} />,
  Squares: () => <Plate mode="block" field="swirl" cellSize={3} levels={4} />,
  "LED panel": () => <Plate mode="led" field="ripple" cellSize={9} />,
  Lines: () => <Plate mode="lines" field="silk" cellSize={6} />,
  "A photo, in dots": () => <Plate src={LAKE} mode="dot" cellSize={5} wave={0} strength={0.4} />,
  "A photo, in halftone": () => <Plate src={PEOPLE.yuna} mode="halftone" cellSize={4} wave={0} />,
  "A photo, 1 bit": () => <Plate src={LAKE} mode="block" cellSize={2} levels={2} strength={1} wave={0} />,
};

export const props = [
  {
    name: "mode",
    type: '"block" | "dot" | "led" | "halftone" | "lines"',
    default: '"block"',
    description: "How a cell draws its tone: a square, a disc, a lamp, a printer's dot or a heavier line.",
  },
  {
    name: "field",
    type: '"silk" | "waves" | "ripple" | "swirl" | "sphere"',
    default: '"silk"',
    description: "What moves when there is no `src`.",
  },
  { name: "src", type: "string", description: "A picture to dither, its tones levelled; without one, `field` plays." },
  { name: "cellSize", type: "number", default: "3", description: "CSS pixels per cell." },
  { name: "levels", type: "number", default: "4", description: "Quantisation steps, 2–6." },
  {
    name: "strength",
    type: "number",
    default: "0.9",
    description: "How hard the Bayer matrix perturbs the threshold.",
  },
  { name: "wave", type: "number", default: "0.25", description: "Amplitude of the travelling swell, 0–1." },
  {
    name: "interactive",
    type: "boolean",
    default: "false",
    description: "The field answers the pointer.",
  },
  {
    name: "waveRadius",
    type: "number",
    default: "120",
    description: "How far the pointer reaches, in CSS pixels.",
  },
  { name: "fps", type: "number", default: "20", description: "Frame rate; the texture is deliberately slow." },
  { name: "hue", type: "number", description: "OKLCH hue overriding the accent." },
  { name: "opacity", type: "number", default: "0.5", description: "Opacity at texture 1, × --texture-gain × gain." },
  { name: "gain", type: "number", default: "1", description: "This call site's multiplier on the Texture dial." },
  {
    name: "shape",
    type: '"full" | "soft" | "edges" | "corner" | "band" | "side-left" | "side-right"',
    default: '"full"',
    description: "Mask: where the texture may show.",
  },
];
