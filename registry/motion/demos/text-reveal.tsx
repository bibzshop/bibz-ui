import { TextReveal } from "@/registry/motion/ui/text-reveal";

import { Replay } from "./shared/replay";

export default function TextRevealDemo() {
  return (
    <Replay>
      <TextReveal as="h2" by="chars" className="text-center text-5xl font-semibold tracking-tight text-foreground">
        Motion that follows the style
      </TextReveal>
    </Replay>
  );
}

const line = "Every style sets its own tempo";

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
        Split by lines, the text is measured once it is laid out, so each visual line slides out of its own clip,
        whatever the width of the column.
      </TextReveal>
    </Replay>
  ),
  "On view": () => (
    <div className="h-64 w-full overflow-auto rounded-(--card-radius) border border-line p-6">
      <p className="h-72 text-muted-foreground">Scroll down…</p>
      <TextReveal trigger="view" once={false} effect="blur" className="text-3xl font-semibold text-foreground">
        Plays each time it enters
      </TextReveal>
      <div className="h-32" />
    </div>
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
