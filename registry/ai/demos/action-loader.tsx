import { useEffect, useState } from "react";

import {
  ActionLoader,
  LOADER_ACTIONS,
  LOADER_VARIANTS,
  type LoaderAction,
  type LoaderVariant,
} from "@/registry/ai/ui/action-loader";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";

const ACTION_LABELS: Record<LoaderAction, string> = {
  think: "Think",
  tool: "Tool",
  write: "Write",
  search: "Search",
  success: "Success",
  error: "Error",
};

const VARIANT_LABELS: Record<LoaderVariant, string> = {
  dots: "Dots",
  dither: "Dither",
  pixel: "Pixel",
  orbit: "Orbit",
  bar: "Bar",
  glyph: "Glyph",
};

const RUN: { action: LoaderAction; label: string; ms: number }[] = [
  { action: "think", label: "Thinking about the request", ms: 2200 },
  { action: "tool", label: "Reading 3 files", ms: 2000 },
  { action: "write", label: "Writing the answer", ms: 2200 },
  { action: "success", label: "Done in 6.4 s", ms: 2400 },
];

export const layout = "padded";

/** One agent run, looping: think → tool → write → success. */
function Run({ variant }: { variant: LoaderVariant }) {
  const [step, setStep] = useState(0);
  const current = RUN[step] ?? RUN[0]!;
  useEffect(() => {
    const id = setTimeout(() => setStep((s) => (s + 1) % RUN.length), current.ms);
    return () => clearTimeout(id);
  }, [current.ms]);
  return <ActionLoader action={current.action} variant={variant} size="lg" label={current.label} />;
}

export default function ActionLoaderDemo() {
  const [variant, setVariant] = useState<LoaderVariant>("dots");
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex h-10 items-center">
        <Run key={variant} variant={variant} />
      </div>
      <SegmentedControl
        label="Variant"
        size="sm"
        value={variant}
        onValueChange={setVariant}
        options={LOADER_VARIANTS.map((v) => ({ value: v, label: VARIANT_LABELS[v] }))}
      />
    </div>
  );
}

function Bench() {
  const [round, setRound] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <div
        key={round}
        className="grid grid-cols-[auto_repeat(6,minmax(0,1fr))] items-center gap-x-6 gap-y-5 text-muted-foreground text-xs"
      >
        <span />
        {LOADER_ACTIONS.map((a) => (
          <span key={a} className="text-center">
            {ACTION_LABELS[a]}
          </span>
        ))}
        {LOADER_VARIANTS.map((v) => (
          <div key={v} className="contents">
            <span className="font-medium">{VARIANT_LABELS[v]}</span>
            {LOADER_ACTIONS.map((a) => (
              <span key={a} className="flex justify-center">
                <ActionLoader action={a} variant={v} size="lg" />
              </span>
            ))}
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setRound((r) => r + 1)}>
        Replay success and error
      </Button>
    </div>
  );
}

export const variants = {
  "Actions × variants": Bench,
  "Agent runs": () => (
    <div className="grid gap-4 sm:grid-cols-2">
      {LOADER_VARIANTS.map((v) => (
        <div key={v} className="flex h-8 items-center">
          <Run variant={v} />
        </div>
      ))}
    </div>
  ),
  Sizes: () => (
    <div className="flex flex-col gap-3">
      {(["sm", "default", "lg"] as const).map((s) => (
        <ActionLoader key={s} action="search" variant="orbit" size={s} label={`Searching the docs (${s})`} />
      ))}
    </div>
  ),
  Tones: () => (
    <div className="flex flex-col gap-3">
      <ActionLoader action="tool" variant="glyph" label="auto: primary while it runs" />
      <ActionLoader action="tool" variant="glyph" tone="muted" label="muted: quiet in a dense list" />
      <ActionLoader action="error" variant="glyph" label="auto: destructive once it fails" />
    </div>
  ),
};

export const props = [
  {
    name: "action",
    type: '"think" | "tool" | "write" | "search" | "success" | "error"',
    default: '"think"',
    description: "What the agent is doing. Success and error play once and hold; a change animates.",
  },
  {
    name: "variant",
    type: '"dots" | "dither" | "pixel" | "orbit" | "bar" | "glyph"',
    default: '"dots"',
    description: "5×5 points, 1-bit canvas, 8×8 sprite, SVG particles, thin bar or animated icon.",
  },
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "16, 20 or 32 px." },
  {
    name: "label",
    type: "React.ReactNode",
    default: "—",
    description: "Shimmers while running (string labels). With a label the loader is a status.",
  },
  {
    name: "tone",
    type: '"auto" | "muted" | "primary"',
    default: '"auto"',
    description: "`auto`: primary while running, success or destructive at the end.",
  },
];
