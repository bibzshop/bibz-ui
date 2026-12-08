import { DitherField } from "@/registry/fx/ui/dither-field/dither-field";

function Label({ children }: { children: string }) {
  return <span className="absolute top-3 left-3 font-mono text-xs">{children}</span>;
}

export default function DitherFieldDemo() {
  return (
    <div className="relative h-full">
      <DitherField mode="embers" cell={6} className="absolute inset-0" />
      <div className="absolute inset-x-0 top-0 p-8">
        <h3 className="text-2xl font-semibold type-display">Embers</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          A procedural field on the GPU, quantised by Bayer 8×8 into dots that grow and warm with the level.
        </p>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  Noise: () => (
    <div className="relative h-48">
      <DitherField mode="noise" pattern="squares" cell={5} className="absolute inset-0" />
      <Label>noise · squares</Label>
    </div>
  ),
  Scan: () => (
    <div className="relative h-48">
      <DitherField mode="scan" cell={6} className="absolute inset-0" />
      <Label>scan · dots</Label>
    </div>
  ),
  Crosses: () => (
    <div className="relative h-48">
      <DitherField mode="embers" pattern="crosses" cell={8} className="absolute inset-0" />
      <Label>embers · crosses</Label>
    </div>
  ),
  Ascii: () => (
    <div className="relative h-48">
      <DitherField mode="noise" pattern="ascii" className="absolute inset-0" />
      <Label>noise · ascii (canvas 2D)</Label>
    </div>
  ),
  Frozen: () => (
    <div className="relative h-48">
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
