import { TextReveal } from "@/registry/motion/ui/text-reveal";

import { Replay } from "./shared/replay";

export default function TextRevealDemo() {
  return (
    <Replay>
      <div className="flex w-full max-w-3xl flex-col items-center gap-5 text-center">
        <TextReveal as="h2" by="chars" className="text-5xl text-balance type-display sm:text-7xl">
          The quiet part of Friday
        </TextReveal>
        <TextReveal as="p" by="words" effect="blur" delay={420} className="text-lg text-pretty text-muted-foreground">
          Reviews, checks and release notes, done by the time you are back from lunch.
        </TextReveal>
      </div>
    </Replay>
  );
}

export const variants = {
  Effects: () => (
    <Replay>
      <dl className="grid w-full max-w-2xl grid-cols-[auto_1fr] items-baseline gap-x-8 gap-y-5">
        {(["rise", "blur", "clip", "fade"] as const).map((effect, i) => (
          <div key={effect} className="contents">
            <dt className="text-sm text-muted-foreground">{effect}</dt>
            <dd className="text-3xl type-display">
              <TextReveal effect={effect} by={effect === "clip" ? "chars" : "words"} delay={i * 160}>
                Back by Friday evening
              </TextReveal>
            </dd>
          </div>
        ))}
      </dl>
    </Replay>
  ),
  "Line by line": () => (
    <Replay>
      <TextReveal as="p" by="lines" effect="clip" className="max-w-xl text-2xl leading-snug text-pretty">
        The train leaves Stockholm at ten past six, when the platforms are already dark. Nobody hurries. Everyone who
        takes it has nineteen hours to fill and knows it.
      </TextReveal>
    </Replay>
  ),
};

export const props = [
  { name: "children", type: "string", description: "The text." },
  { name: "by", type: '"chars" | "words" | "lines"', default: '"words"' },
  { name: "effect", type: '"rise" | "blur" | "clip" | "fade"', default: '"rise"' },
  { name: "trigger", type: '"mount" | "view"', default: '"mount"' },
  { name: "once", type: "boolean", default: "true", description: "With `view`: false replays on every entry." },
  { name: "delay", type: "number", default: "0", description: "ms before the first piece." },
  {
    name: "stagger",
    type: "number",
    description: "ms between pieces. Default: the style's stagger, scaled per split.",
  },
  { name: "duration", type: "number", description: "ms per piece. Default: the pace of the style." },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
