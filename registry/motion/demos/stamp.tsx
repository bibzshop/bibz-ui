import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Stamp as StampIcon } from "@/registry/core/lib/icons";
import { Stamp, StampFrame, type StampTone } from "@/registry/motion/ui/stamp";

import { Replay } from "./shared/replay";

const TONES: StampTone[] = ["approved", "verified", "paid", "used", "void", "draft", "confidential", "custom"];

export default function StampDemo() {
  const [stamped, setStamped] = React.useState(true);
  const [tone, setTone] = React.useState<StampTone>("approved");

  const applyTone = (next: StampTone) => {
    setTone(next);
    setStamped(false);
    requestAnimationFrame(() => setStamped(true));
  };

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5 overflow-x-clip px-2 py-2">
      <StampFrame
        className="w-full"
        placement="top-right"
        stamp={<Stamp tone={tone} date="2026-12-08" code="AUD-4091" stamped={stamped} />}
      >
        <Card>
          <CardHeader>
            <CardTitle>Invoice #4091</CardTitle>
            <CardDescription>Q4 platform architecture & design system audit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono text-foreground">$4,800.00</span>
            </div>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-muted-foreground">Reviewer</span>
              <span className="text-foreground">Bibz Systems</span>
            </div>
            <div className="flex items-center justify-between font-medium">
              <span className="text-muted-foreground">Total due</span>
              <span className="font-mono text-foreground">$4,800.00</span>
            </div>
          </CardContent>
        </Card>
      </StampFrame>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="sm" onClick={() => setStamped((v) => !v)}>
          <StampIcon className="size-3.5" />
          {stamped ? "Clear stamp" : "Stamp document"}
        </Button>
        {(["approved", "paid", "draft", "void", "confidential"] as const).map((t) => (
          <Button
            key={t}
            size="xs"
            variant={tone === t ? "secondary" : "ghost"}
            onClick={() => applyTone(t)}
            className="capitalize"
          >
            {t}
          </Button>
        ))}
      </div>
    </div>
  );
}

export const variants = {
  Tones: () => (
    <Replay>
      <div className="grid w-full max-w-2xl grid-cols-2 place-items-center gap-6 py-4 sm:grid-cols-4">
        {TONES.map((tone, i) => (
          <Stamp
            key={tone}
            tone={tone}
            date="2026-12-08"
            tilt={i % 2 === 0 ? -7 : 5}
            label={tone === "custom" ? "INTERNAL" : undefined}
          />
        ))}
      </div>
    </Replay>
  ),
  Frames: () => (
    <Replay>
      <div className="flex flex-wrap items-center justify-center gap-8 py-4">
        <div className="flex flex-col items-center gap-3">
          <Stamp tone="verified" frame="double" date="2026-12-08" tilt={-6} />
          <span className="font-mono text-xs text-muted-foreground">double</span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <Stamp tone="approved" frame="solid" code="OK-204" tilt={4} />
          <span className="font-mono text-xs text-muted-foreground">solid</span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <Stamp tone="draft" frame="dashed" date="REV-03" tilt={-5} />
          <span className="font-mono text-xs text-muted-foreground">dashed</span>
        </div>
      </div>
    </Replay>
  ),
};

export const props = [
  {
    name: "tone",
    type: '"approved" | "verified" | "paid" | "used" | "void" | "draft" | "confidential" | "custom"',
    default: '"approved"',
  },
  { name: "frame", type: '"double" | "solid" | "dashed"', default: '"double"' },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"' },
  { name: "label", type: "string", description: "Stamp heading; defaults to the uppercase tone name." },
  { name: "date", type: "string", description: "Optional date shown in the stamp subline." },
  { name: "code", type: "string", description: "Optional audit or reference code shown in the subline." },
  { name: "tilt", type: "number", default: "-8", description: "Settled rotation angle in degrees." },
  {
    name: "stamped",
    type: "boolean",
    default: "true",
    description: "Controls stamp presence and slam-down animation.",
  },
  { name: "className", type: "string" },
];
