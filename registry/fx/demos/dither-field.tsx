import { DitherField } from "@/registry/fx/ui/dither-field/dither-field";

const FRAME = "relative h-48 overflow-hidden rounded-(--card-radius) border border-line";

function Label({ children }: { children: string }) {
  return (
    <span className="absolute top-2 left-2 rounded-(--card-radius) border border-line bg-surface-raised px-2 py-1 font-mono text-xs">
      {children}
    </span>
  );
}

export default function DitherFieldDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] flex-col items-center p-6 pt-[12%] text-center">
      <DitherField mode="embers" cell={6} className="absolute inset-x-0 bottom-0 h-3/5" />
      <div className="relative max-w-md">
        <h3 className="text-3xl font-semibold text-balance type-display sm:text-4xl">Good evening, Noor</h3>
        <p className="mt-3 text-muted-foreground">Three builds finished while you were away.</p>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  Noise: () => (
    <div className={FRAME}>
      <DitherField mode="noise" pattern="squares" cell={5} className="absolute inset-0" />
      <Label>noise · squares</Label>
    </div>
  ),
  Scan: () => (
    <div className={FRAME}>
      <DitherField mode="scan" cell={6} className="absolute inset-0" />
      <Label>scan · dots</Label>
    </div>
  ),
  Crosses: () => (
    <div className={FRAME}>
      <DitherField mode="embers" pattern="crosses" cell={8} className="absolute inset-0" />
      <Label>embers · crosses</Label>
    </div>
  ),
  Ascii: () => (
    <div className={FRAME}>
      <DitherField mode="noise" pattern="ascii" className="absolute inset-0" />
      <Label>noise · ascii (canvas 2D)</Label>
    </div>
  ),
  Frozen: () => (
    <div className={FRAME}>
      <DitherField mode="embers" frozen={30} gain={1.2} className="absolute inset-0" />
      <Label>frozen at t=30 s</Label>
    </div>
  ),
};

export const props = [
  {
    name: "mode",
    type: '"noise" | "embers" | "scan" | "ambient"',
    default: '"noise"',
    description: "The value field.",
  },
  {
    name: "pattern",
    type: '"dots" | "squares" | "crosses" | "ascii"',
    default: '"dots"',
    description: "How a cell is drawn (ascii: canvas 2D).",
  },
  { name: "cell", type: "number", default: "5 (7 in 2D)", description: "Cell side, px." },
  { name: "levels", type: "number", default: "4", description: "Quantisation steps." },
  { name: "gain", type: "number", default: "1", description: "× the Texture dial (--texture-gain)." },
  { name: "fps", type: "number", description: "Frames per second; otherwise by field and activity." },
  {
    name: "frozen",
    type: "boolean | number",
    description: "One still frame, at a reference time or the given seconds.",
  },
  {
    name: "freezeOnReduced",
    type: "boolean",
    default: "true",
    description: "Under reduced motion: a still frame (true) or nothing.",
  },
  { name: "forceCanvas2d", type: "boolean", default: "false", description: "Skip WebGL2." },
];
