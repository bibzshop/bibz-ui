import { DitherField, type DitherFieldProps } from "@/registry/fx/ui/dither-field/dither-field";

function Plate(field: DitherFieldProps) {
  return (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line bg-surface-page">
      <DitherField className="absolute inset-0" {...field} />
    </div>
  );
}

export default function DitherFieldDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] flex-col items-center overflow-hidden p-6 pt-[14%] text-center">
      <DitherField mode="embers" cell={7} className="absolute inset-x-0 bottom-0 h-3/5" />
      <div className="relative max-w-lg">
        <h3 className="text-4xl text-balance type-display sm:text-5xl">Good evening, Noor</h3>
        <p className="mt-4 text-muted-foreground">Three builds finished while you were away.</p>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Embers, in crosses": () => <Plate mode="embers" pattern="crosses" cell={9} />,
  "Grain, in squares": () => <Plate mode="noise" pattern="squares" cell={5} />,
  "A scan": () => <Plate mode="scan" cell={7} />,
  "Embers, held still": () => <Plate mode="embers" frozen={30} cell={6} />,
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
