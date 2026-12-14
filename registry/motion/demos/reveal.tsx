import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Reveal, type RevealEffect } from "@/registry/motion/ui/reveal";

import { Replay } from "./shared/replay";

const effects: RevealEffect[] = ["rise", "fade", "scale", "blur", "clip", "slide-left", "slide-right"];

export default function RevealDemo() {
  return (
    <Replay>
      <Reveal trigger="mount" className="w-full max-w-sm">
        <Card>
          <CardHeader>
            <CardTitle>Quarterly report</CardTitle>
            <CardDescription>Revenue grew 24% while costs stayed flat.</CardDescription>
          </CardHeader>
          <CardContent className="h-24 rounded-(--radius) bg-gradient-to-br from-primary/40 to-primary/5" />
        </Card>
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
            delay={i * 90}
            className="rounded-(--card-radius) border border-line bg-surface-raised p-4 text-sm text-foreground"
          >
            {effect}
          </Reveal>
        ))}
      </div>
    </Replay>
  ),
  "On scroll": () => (
    <div className="h-80 w-full overflow-auto rounded-(--card-radius) border border-line">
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
    </div>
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
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 2." },
  { name: "distance", type: "number", default: "1", description: "Multiplier of the style's travel." },
  { name: "amount", type: "number", default: "0.25", description: "Share visible before it plays." },
  { name: "asChild", type: "boolean", default: "false" },
];
