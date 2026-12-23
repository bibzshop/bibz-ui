import { DitherVeil, DitherVeilContent, DitherVeilCopy, DitherVeilTrigger } from "@/registry/fx/ui/dither-veil";

const API_KEY = "bz_live_9f4e2a8c1d7b6034e8a9";
const SIGNING_SECRET = "whsec_7a3c9e1f04d8b2a6c5e1";

/** Press the dots: they open from under the finger and close by themselves. */
export default function DitherVeilDemo() {
  return (
    <div className="w-full max-w-md">
      <p className="mb-3 text-sm text-muted-foreground">Everything you own</p>
      <DitherVeil value="$142,890.40" cellSize={6} className="rounded-(--card-radius) p-2 shadow-(--card-shadow)">
        <DitherVeilContent className="rounded-[calc(var(--card-radius)-0.5rem)] px-5 py-6 text-5xl leading-none tabular-nums type-display">
          $142,890
        </DitherVeilContent>
        <div className="flex flex-col gap-1 self-stretch">
          <DitherVeilTrigger />
          <DitherVeilCopy />
        </div>
      </DitherVeil>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "An API key": () => (
    <DitherVeil value={API_KEY} className="w-full max-w-md">
      {API_KEY}
    </DitherVeil>
  ),
  "Hold to look": () => (
    <DitherVeil value={SIGNING_SECRET} mode="hold" className="w-full max-w-md">
      <DitherVeilContent className="font-mono text-sm">{SIGNING_SECRET}</DitherVeilContent>
      <DitherVeilTrigger>Hold</DitherVeilTrigger>
      <DitherVeilCopy />
    </DitherVeil>
  ),
  "Still, and open until closed": () => (
    <DitherVeil value={API_KEY} animated={false} autoLockMs={0} cellSize={5} className="w-full max-w-md">
      {API_KEY}
    </DitherVeil>
  ),
};

export const props = [
  { name: "value", type: "string", description: "What `DitherVeilCopy` copies, and what shows without children." },
  {
    name: "mode",
    type: '"toggle" | "hold"',
    default: '"toggle"',
    description: "Click to open and close, or hold to look.",
  },
  {
    name: "autoLockMs",
    type: "number",
    default: "8000",
    description: "How long it stays open, in ms (0: until closed).",
  },
  { name: "animated", type: "boolean", default: "true", description: "The dots breathe while the veil is down." },
  { name: "cellSize", type: "number", default: "4", description: "Dot pitch in CSS pixels." },
  { name: "revealed", type: "boolean", description: "Controlled revealed state." },
  { name: "defaultRevealed", type: "boolean", default: "false", description: "Initial uncontrolled revealed state." },
  { name: "onRevealedChange", type: "(revealed: boolean) => void", description: "Called when reveal state changes." },
];
