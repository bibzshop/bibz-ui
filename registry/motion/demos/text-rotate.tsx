import { TextRotate } from "@/registry/motion/ui/text-rotate";

export default function TextRotateDemo() {
  return (
    <h2 className="text-center text-5xl text-balance type-display sm:text-7xl">
      Made for <TextRotate className="text-primary" words={["designers", "founders", "night shifts", "everyone"]} />
    </h2>
  );
}

export const variants = {
  "By words": () => (
    <p className="text-2xl text-muted-foreground">
      Made for <TextRotate by="words" className="text-foreground" words={["small teams", "big launches", "you"]} />
    </p>
  ),
};

export const props = [
  { name: "words", type: "string[]", description: "The words to cycle through." },
  { name: "interval", type: "number", default: "2200", description: "ms a word stays." },
  { name: "by", type: '"chars" | "words"', default: '"chars"' },
  { name: "stagger", type: "number", description: "ms between letters. Default from the style." },
  { name: "duration", type: "number", description: "ms of a swap. Default from the style." },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
