import { TextScramble } from "@/registry/motion/ui/text-scramble";

import { Replay } from "./shared/replay";

const FLIGHTS = [
  { time: "18:05", to: "OSLO", status: "BOARDING" },
  { time: "18:20", to: "LISBON", status: "GATE B12" },
  { time: "18:45", to: "SINGAPORE", status: "ON TIME" },
  { time: "19:10", to: "MONTREAL", status: "DELAYED" },
];

export default function TextScrambleDemo() {
  return (
    <Replay>
      <dl className="w-full max-w-xl divide-y divide-line font-mono">
        {FLIGHTS.map((f, i) => (
          <div key={f.to} className="grid grid-cols-[auto_1fr_auto] items-baseline gap-5 py-3.5">
            <dt className="text-sm text-muted-foreground tabular-nums">{f.time}</dt>
            <dd className="text-xl sm:text-3xl">
              <TextScramble delay={i * 80}>{f.to}</TextScramble>
            </dd>
            <dd className="text-sm text-muted-foreground">
              <TextScramble delay={i * 80 + 120}>{f.status}</TextScramble>
            </dd>
          </div>
        ))}
      </dl>
    </Replay>
  );
}

export const variants = {
  "Under the pointer": () => (
    <nav aria-label="Sections" className="flex gap-8 font-mono text-lg text-muted-foreground">
      {["Work", "About", "Journal", "Contact"].map((label) => (
        <a key={label} href="#top" className="hover:text-foreground">
          <TextScramble trigger="hover">{label}</TextScramble>
        </a>
      ))}
    </nav>
  ),
  "Other glyphs": () => (
    <Replay className="flex w-full flex-col items-center gap-4 font-mono text-xl">
      <TextScramble chars="blocks">Out of blocks</TextScramble>
      <TextScramble chars="braille" from="center">
        Out of braille, from the centre
      </TextScramble>
      <TextScramble chars="01" cursor="_" from="right">
        Out of bits, behind a cursor
      </TextScramble>
    </Replay>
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
