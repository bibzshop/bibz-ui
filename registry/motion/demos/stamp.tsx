import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Stamp, StampFrame, type StampTone } from "@/registry/motion/ui/stamp";

import { Replay } from "./shared/replay";

const LINES = [
  ["Brand design, 6 days", "$4,200.00"],
  ["Print proofs", "$600.00"],
  ["Total", "$4,800.00"],
] as const;

const TONES: StampTone[] = ["approved", "verified", "paid", "used", "void", "draft", "confidential", "custom"];

export default function StampDemo() {
  const [tone, setTone] = React.useState<StampTone>("paid");
  const [stamped, setStamped] = React.useState(true);

  const press = (next: StampTone) => {
    setTone(next);
    setStamped(false);
    requestAnimationFrame(() => setStamped(true));
  };

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6 px-2 py-4">
      <StampFrame
        className="w-full"
        placement="bottom-right"
        stamp={<Stamp tone={tone} size="lg" date="8 Dec 2026" stamped={stamped} />}
      >
        <Card>
          <CardHeader>
            <CardTitle>Invoice 4091</CardTitle>
            <CardDescription>Halyard Studio</CardDescription>
          </CardHeader>
          <CardContent className="pb-28">
            <dl className="divide-y divide-line text-sm">
              {LINES.map(([label, amount]) => (
                <div key={label} className="flex justify-between py-2.5 last:pb-0 ">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="tabular-nums">{amount}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </StampFrame>
      <div className="flex gap-2">
        {(["paid", "approved", "void"] as const).map((t) => (
          <Button key={t} size="sm" variant="outline" onClick={() => press(t)} className="capitalize">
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
            date="Dec 8, 2026"
            tilt={i % 2 === 0 ? -7 : 5}
            label={tone === "custom" ? "Internal" : undefined}
          />
        ))}
      </div>
    </Replay>
  ),
  Frames: () => (
    <Replay>
      <div className="flex flex-wrap items-center justify-center gap-8 py-4">
        <div className="flex flex-col items-center gap-3">
          <Stamp tone="verified" frame="double" date="Dec 8, 2026" tilt={-6} />
          <span className="text-xs text-muted-foreground">double</span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <Stamp tone="approved" frame="solid" code="OK-204" tilt={4} />
          <span className="text-xs text-muted-foreground">solid</span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <Stamp tone="draft" frame="dashed" date="REV-03" tilt={-5} />
          <span className="text-xs text-muted-foreground">dashed</span>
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
  { name: "label", type: "string", description: "Stamp heading; defaults to the tone name." },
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
