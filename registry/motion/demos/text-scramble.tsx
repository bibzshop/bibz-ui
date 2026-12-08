import { TextScramble } from "@/registry/motion/ui/text-scramble";

import { Replay } from "./shared/replay";

export default function TextScrambleDemo() {
  return (
    <Replay>
      <TextScramble as="h2" className="font-mono text-4xl font-semibold tracking-tight text-foreground">
        DECRYPTING SIGNAL
      </TextScramble>
    </Replay>
  );
}

export const variants = {
  "Glyph sets": () => (
    <Replay className="grid gap-3 font-mono text-xl text-foreground">
      <TextScramble chars="blocks">Blocks glyph set</TextScramble>
      <TextScramble chars="braille" from="center">
        Braille, from the centre
      </TextScramble>
      <TextScramble chars="01" cursor="_" from="right">
        Binary with a cursor
      </TextScramble>
    </Replay>
  ),
  Hover: () => (
    <div className="flex gap-6 font-mono text-sm uppercase tracking-widest text-muted-foreground">
      {["Work", "About", "Journal", "Contact"].map((label) => (
        <a key={label} href="#top" className="hover:text-foreground">
          <TextScramble trigger="hover">{label}</TextScramble>
        </a>
      ))}
    </div>
  ),
};

export const props = [
  { name: "children", type: "string", description: "The text." },
  {
    name: "trigger",
    type: '"mount" | "view" | "hover"',
    default: '"mount"',
    description: "Hover also replays on focus.",
  },
  {
    name: "chars",
    type: "string",
    default: '"A-Z0-9!#%_"',
    description: 'Glyphs: ranges, or "uppercase", "symbols", "blocks", "braille"…',
  },
  { name: "from", type: '"left" | "center" | "right" | "random"', default: '"left"' },
  { name: "cursor", type: "boolean | string", default: "false" },
  { name: "revealRate", type: "number", description: "Characters per second. Default from the style's tempo." },
  { name: "delay", type: "number", default: "0" },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
