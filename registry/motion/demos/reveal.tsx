import { DUNES, LAKE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Picture } from "@/registry/base/ui/picture";
import { Reveal, type RevealEffect } from "@/registry/motion/ui/reveal";

import { Replay } from "./shared/replay";

export default function RevealDemo() {
  return (
    <Replay>
      <div className="grid w-full max-w-3xl grid-cols-5 items-end gap-3 sm:gap-5">
        <Reveal trigger="mount" className="col-span-3">
          <Picture src={LAKE} alt="A lake at first light" ratio="4 / 3" />
        </Reveal>
        <Reveal trigger="mount" delay={110} className="col-span-2">
          <Picture src={DUNES} alt="Dunes in the evening" ratio="3 / 4" />
        </Reveal>
        <Reveal trigger="mount" delay={220} className="col-span-5">
          <h3 className="text-3xl text-balance type-display sm:text-4xl">Six days without a road</h3>
          <p className="mt-2 text-muted-foreground">Ines Carrow, 24 pictures</p>
        </Reveal>
      </div>
    </Replay>
  );
}

const EFFECTS: RevealEffect[] = ["rise", "fade", "scale", "blur", "clip", "slide-left", "slide-right"];
const ROWS = [
  { src: LAKE, place: "Halden", note: "The boat leaves before the coffee is ready." },
  { src: DUNES, place: "Erg Chebbi", note: "The wind took the path back before we did." },
  { src: STAIRS, place: "Kolumba", note: "One hour of sun a day, always on the same step." },
];

export const variants = {
  Effects: () => (
    <Replay>
      <div className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
        {EFFECTS.map((effect, i) => (
          <Reveal key={effect} trigger="mount" effect={effect} delay={i * 60}>
            <Picture src={[LAKE, DUNES, STAIRS][i % 3] ?? LAKE} alt="" ratio="4 / 3" />
            <p className="mt-2 text-sm text-muted-foreground">{effect}</p>
          </Reveal>
        ))}
      </div>
    </Replay>
  ),
  "On scroll": () => (
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
      tabIndex={0}
      aria-label="Three places"
      className="h-96 w-full max-w-2xl overflow-x-hidden overflow-y-auto rounded-(--card-radius) border border-line"
    >
      <div className="grid gap-20 p-6 pb-24">
        {ROWS.map(({ src, place, note }, i) => (
          <Reveal key={place} once={false} effect={i % 2 ? "slide-left" : "slide-right"}>
            <Picture src={src} alt={place} ratio="16 / 9" />
            <h4 className="mt-4 text-2xl type-display">{place}</h4>
            <p className="mt-1 text-muted-foreground">{note}</p>
          </Reveal>
        ))}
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
  { name: "duration", type: "number", description: "ms. Default: the pace of the style." },
  { name: "distance", type: "number", default: "1", description: "Multiplier of the style's travel." },
  { name: "amount", type: "number", default: "0.25", description: "Share visible before it plays." },
  { name: "asChild", type: "boolean", default: "false" },
];
