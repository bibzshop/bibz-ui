import { useState } from "react";

import { DUNES, LAKE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { RotateCcw } from "@/registry/core/lib/icons";
import { ImageReveal, type ImageRevealStyle } from "@/registry/motion/ui/image-reveal";

const WAYS: readonly { value: ImageRevealStyle; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "mist", label: "Mist" },
  { value: "reeded", label: "Reeded" },
  { value: "dissolve", label: "Dots" },
  { value: "dither", label: "Cells" },
  { value: "film", label: "Film" },
  { value: "curtain", label: "Light" },
  { value: "sand", label: "Sand" },
];

export default function ImageRevealDemo() {
  const [reveal, setReveal] = useState<ImageRevealStyle>("auto");
  const [run, setRun] = useState(0);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <ImageReveal
        key={`${reveal}-${run}`}
        src={LAKE}
        alt="A lake at first light, ridges in the haze"
        reveal={reveal}
        duration={1.4}
        aspectRatio="16 / 10"
      />
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 overflow-x-auto">
          <SegmentedControl
            size="sm"
            options={WAYS}
            value={reveal}
            onValueChange={(value) => setReveal(value as ImageRevealStyle)}
            label="Way of arriving"
          />
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Play again" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw />
        </Button>
      </div>
    </div>
  );
}

const TRIPS = [
  { src: DUNES, alt: "Dunes in the evening", place: "Erg Chebbi", note: "4 nights", reveal: "dissolve" },
  { src: STAIRS, alt: "A stairwell in raking light", place: "Kolumba", note: "1 afternoon", reveal: "reeded" },
  { src: LAKE, alt: "A lake at first light", place: "Halden", note: "6 nights", reveal: "dither" },
] as const;

export const variants = {
  "Under the pointer": () => (
    <div className="grid w-full max-w-4xl gap-5 sm:grid-cols-3">
      {TRIPS.map(({ src, alt, place, note, reveal }) => (
        <ImageReveal
          key={place}
          src={src}
          alt={alt}
          reveal={reveal}
          trigger="hover"
          aspectRatio="3 / 4"
          caption={
            <>
              <span className="text-foreground">{place}</span>
              <span>{note}</span>
            </>
          }
        />
      ))}
    </div>
  ),
  "Turned back": function TurnedBack() {
    const [on, setOn] = useState(false);
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <ImageReveal src={DUNES} alt="Dunes in the evening" reveal="mist" revealed={on} aspectRatio="4 / 3" />
        <Button variant="outline" onClick={() => setOn((v) => !v)}>
          {on ? "Blur it again" : "Pull focus"}
        </Button>
      </div>
    );
  },
};

export const props = [
  { name: "src", type: "string", description: "Image source URL or inline SVG/data URI." },
  { name: "alt", type: "string", description: "Accessible alternative text for the image." },
  {
    name: "reveal",
    type: '"auto" | "reeded" | "mist" | "dither" | "film" | "curtain" | "dissolve" | "sand"',
    default: '"auto"',
    description: 'How it arrives. "auto" follows the page: its render, its effect, then its nerves.',
  },
  {
    name: "effect",
    type: "EffectProp",
    default: '"inherit"',
    description: "Material effect modifier. Dither and dot also keep the picture printed once it is there.",
  },
  {
    name: "trigger",
    type: '"mount" | "view" | "hover" | "manual"',
    default: '"mount"',
    description: "When it plays. On hover or by hand, a veiled version of the picture waits.",
  },
  { name: "revealed", type: "boolean", description: "Controlled state; can be turned back half-way." },
  { name: "duration", type: "number", description: "Seconds. Defaults to the pace of the style." },
  { name: "aspectRatio", type: "string", default: '"16 / 10"', description: "Shape of the frame." },
  { name: "caption", type: "ReactNode", description: "A line under the frame." },
];
