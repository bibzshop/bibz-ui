import { TextReveal } from "@/registry/motion/ui/text-reveal";

import { Replay } from "./shared/replay";

export default function TextRevealDemo() {
  return (
    <Replay>
      <div className="flex max-w-2xl flex-col items-center gap-4 text-center">
        <TextReveal as="h2" by="words" className="text-4xl font-semibold text-balance type-display sm:text-6xl">
          Work that ships itself on Friday
        </TextReveal>
        <TextReveal as="p" by="words" effect="blur" delay={280} className="text-lg text-pretty text-muted-foreground">
          Reviews, checks and release notes, done by the time you are back from lunch.
        </TextReveal>
      </div>
    </Replay>
  );
}

const line = "Back by Friday evening";

export const variants = {
  Effects: () => (
    <Replay className="grid w-full gap-4 text-2xl font-medium text-foreground">
      <TextReveal effect="rise">{`Rise — ${line}`}</TextReveal>
      <TextReveal effect="blur">{`Blur — ${line}`}</TextReveal>
      <TextReveal effect="clip" by="chars">{`Clip — ${line}`}</TextReveal>
      <TextReveal effect="fade">{`Fade — ${line}`}</TextReveal>
    </Replay>
  ),
  Lines: () => (
    <Replay>
      <TextReveal as="p" by="lines" effect="clip" className="max-w-md text-lg leading-relaxed text-muted-foreground">
        The train leaves Stockholm at ten past six, when the platforms are already dark. Nobody hurries. Everyone who
        takes it has nineteen hours to fill and knows it.
      </TextReveal>
    </Replay>
  ),
  "On view": () => (
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
      tabIndex={0}
      aria-label="Scroll area"
      className="h-64 w-full overflow-auto rounded-(--card-radius) border border-line p-6"
    >
      <p className="h-72 text-muted-foreground">Scroll down…</p>
      <TextReveal trigger="view" once={false} effect="blur" className="text-3xl font-semibold text-foreground">
        Plays each time it enters
      </TextReveal>
      <div className="h-32" />
    </section>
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
  { name: "duration", type: "number", description: "ms per piece. Default: the style's slower duration × 1.8." },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
