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
      <dl className="grid w-full max-w-md gap-px overflow-hidden rounded-(--card-radius) border border-line bg-line font-mono shadow-(--card-shadow)">
        {FLIGHTS.map((f, i) => (
          <div key={f.to} className="grid grid-cols-[4rem_1fr_auto] items-baseline gap-4 bg-surface-raised px-5 py-3.5">
            <dt className="text-sm text-muted-foreground tabular-nums">{f.time}</dt>
            <dd className="text-lg font-semibold">
              <TextScramble delay={i * 80}>{f.to}</TextScramble>
            </dd>
            <dd className="text-sm">
              <TextScramble delay={i * 80 + 120}>{f.status}</TextScramble>
            </dd>
          </div>
        ))}
      </dl>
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
