import { DotGrid, DotWave, Loader, RunningDot } from "@/registry/ai/ui/loader";

export default function LoaderDemo() {
  return (
    <div className="flex flex-col items-start gap-4 text-muted-foreground text-sm">
      <span className="flex items-center gap-2.5">
        <DotGrid className="text-primary" /> Thinking about your question
      </span>
      <span className="flex items-center gap-2.5">
        <Loader /> Claude is typing
      </span>
      <span className="flex items-center gap-2.5">
        <DotWave className="text-primary" /> Listening…
      </span>
      <span className="flex items-center gap-2.5">
        <RunningDot /> Weekly report · still answering
      </span>
    </div>
  );
}

export const variants = {
  // The grid's order follows the effect: try the site's effect menu, or force one.
  "Dot grid, by effect": () => (
    <div className="flex items-center gap-8 text-primary">
      {(["none", "dither", "dot"] as const).map((effect) => (
        <span key={effect} className="flex flex-col items-center gap-2">
          <DotGrid size={5} effect={effect} className="size-8" />
          <span className="font-mono text-[11px] text-muted-foreground">{effect}</span>
        </span>
      ))}
    </div>
  ),
  "Wave driven by a level": () => (
    <div className="flex items-end gap-6 text-primary">
      {[0.15, 0.5, 0.9].map((level) => (
        <span key={level} className="flex flex-col items-center gap-2">
          <DotWave level={level} bars={7} className="h-6" />
          <span className="font-mono text-[11px] text-muted-foreground">{level}</span>
        </span>
      ))}
    </div>
  ),
};

export const props = [
  { name: "DotGrid size", type: "3 | 4 | 5", default: "3", description: "Dots per side." },
  {
    name: "DotGrid effect",
    type: '"none" | "dither" | "dot" | …',
    default: "the site's",
    description: "Diagonal sweep, Bayer order, or a ripple from the centre.",
  },
  { name: "DotWave bars", type: "number", default: "5" },
  { name: "DotWave level", type: "number (0–1)", description: "Live amplitude; absent, the dots idle." },
];
