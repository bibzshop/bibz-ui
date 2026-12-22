import { Reveal, type RevealEffect } from "@/registry/motion/ui/reveal";

import { Replay } from "./shared/replay";
import { Scenery } from "./shared/scenery";

const effects: RevealEffect[] = ["rise", "fade", "scale", "blur", "clip", "slide-left", "slide-right"];

export default function RevealDemo() {
  return (
    <Replay>
      <Reveal
        trigger="mount"
        className="w-full max-w-sm overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
      >
        <div className="aspect-video">
          <Scenery />
        </div>
        <div className="p-5">
          <h3 className="text-lg font-semibold type-display">Six days in Lofoten</h3>
          <p className="mt-1 text-sm text-muted-foreground">Photo essay · 24 pictures</p>
        </div>
      </Reveal>
    </Replay>
  );
}

export const variants = {
  Effects: () => (
    <Replay>
      <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {effects.map((effect, i) => (
          <Reveal
            key={effect}
            trigger="mount"
            effect={effect}
            delay={i * 40}
            className="rounded-(--card-radius) border border-line bg-surface-raised p-4 text-sm text-foreground"
          >
            {effect}
          </Reveal>
        ))}
      </div>
    </Replay>
  ),
  "On scroll": () => (
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
      tabIndex={0}
      aria-label="Launch plan"
      className="h-80 w-full overflow-auto rounded-(--card-radius) border border-line"
    >
      <div className="grid gap-6 p-6">
        {["Plan the launch", "Design the page", "Write the copy", "Ship to staging", "Collect feedback", "Go live"].map(
          (step, i) => (
            <Reveal key={step} once={false} effect={i % 2 ? "slide-left" : "slide-right"}>
              <div className="rounded-(--card-radius) border border-line bg-surface-raised p-5">
                <div className="text-xs tabular-nums text-muted-foreground">Step {i + 1} of 6</div>
                <div className="mt-1 text-lg font-semibold tracking-tight text-foreground">{step}</div>
              </div>
            </Reveal>
          ),
        )}
      </div>
    </section>
  ),
};

export const props = [
  {
    name: "effect",
    type: '"rise" | "fade" | "scale" | "blur" | "clip" | "slide-left" | "slide-right"',
    default: '"rise"',
  },
  { name: "trigger", type: '"view" | "mount"', default: '"view"' },
  { name: "once", type: "boolean", default: "true", description: "false replays on every entry." },
  { name: "delay", type: "number", default: "0" },
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 1.3." },
  { name: "distance", type: "number", default: "1", description: "Multiplier of the style's travel." },
  { name: "amount", type: "number", default: "0.25", description: "Share visible before it plays." },
  { name: "asChild", type: "boolean", default: "false" },
];
