import type { ReactNode } from "react";

import { Button } from "@/registry/base/ui/button";
import { Dither } from "@/registry/fx/ui/dither";

/** An inline artwork (no network): three soft blobs, dithered into the palette. */
const ARTWORK = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
    <defs><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
    <rect width="320" height="200" fill="#000"/>
    <circle cx="90" cy="110" r="80" fill="url(#g)"/><circle cx="220" cy="70" r="60" fill="url(#g)"/><circle cx="250" cy="160" r="45" fill="url(#g)"/>
  </svg>`,
)}`;

const FRAME = "relative flex h-48 items-end overflow-hidden rounded-(--card-radius) border border-line";

function Caption({ children }: { children: ReactNode }) {
  return (
    <div className="relative m-2 rounded-(--card-radius) border border-line bg-surface-raised px-2 py-1 font-mono text-xs">
      {children}
    </div>
  );
}

export default function DitherDemo() {
  return (
    <div className="relative flex h-full min-h-[inherit] p-6 sm:items-center sm:p-12">
      <Dither
        mode="dot"
        cellSize={4}
        shape="side-right"
        wave={0.5}
        opacity={0.95}
        interactive
        className="max-sm:top-1/2"
      />
      <div className="relative max-w-sm">
        <h3 className="text-3xl font-semibold text-balance type-display sm:text-4xl">Every deploy, on the record</h3>
        <p className="mt-3 text-pretty text-muted-foreground">
          Release notes, rollbacks and approvals in one timeline your whole team can read.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button>Start a project</Button>
          <Button variant="outline">Read the docs</Button>
        </div>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Halftone dots": () => (
    <div className={FRAME}>
      <Dither mode="dot" cellSize={5} opacity={0.9} />
      <Caption>mode="dot" cellSize=5</Caption>
    </div>
  ),
  "Square cells": () => (
    <div className={FRAME}>
      <Dither mode="block" cellSize={3} levels={4} opacity={0.9} />
      <Caption>mode="block" cellSize=3</Caption>
    </div>
  ),
  "LED panel": () => (
    <div className={FRAME}>
      <Dither mode="led" cellSize={8} wave={0.8} opacity={1} />
      <Caption>mode="led" wave=0.8</Caption>
    </div>
  ),
  Artwork: () => (
    <div className={FRAME}>
      <Dither src={ARTWORK} mode="block" cellSize={3} opacity={1} />
      <Caption>src=artwork</Caption>
    </div>
  ),
  "Corner, quiet": () => (
    <div className="relative flex h-48 items-start overflow-hidden rounded-(--card-radius) border border-line p-4">
      <Dither shape="corner" opacity={0.5} />
      <div className="relative">
        <div className="text-xs text-muted-foreground">Revenue</div>
        <div className="text-3xl font-semibold tabular-nums">$48,210</div>
      </div>
    </div>
  ),
  "Two-bit, slow": () => (
    <div className={FRAME}>
      <Dither mode="block" levels={2} cellSize={4} fps={4} wave={0} opacity={0.8} />
      <Caption>levels=2</Caption>
    </div>
  ),
  Interactive: () => (
    <div className={FRAME}>
      <Dither mode="dot" cellSize={4} interactive waveRadius={140} opacity={0.95} />
      <Caption>interactive waveRadius=140</Caption>
    </div>
  ),
};

export const props = [
  {
    name: "mode",
    type: '"dot" | "block" | "led"',
    default: '"block"',
    description: "Halftone discs, square cells or a lit LED panel.",
  },
  { name: "src", type: "string", description: "Artwork to dither; omitted, a procedural field." },
  { name: "cellSize", type: "number", default: "3", description: "CSS pixels per cell." },
  { name: "levels", type: "number", default: "4", description: "Quantisation steps, 2–6." },
  {
    name: "strength",
    type: "number",
    default: "0.9",
    description: "How hard the Bayer matrix perturbs the threshold.",
  },
  { name: "wave", type: "number", default: "0.25", description: "Amplitude of the travelling swell, 0–1." },
  {
    name: "interactive",
    type: "boolean",
    default: "false",
    description: "Create a subtle Bayer wave ripple around the pointer.",
  },
  {
    name: "waveRadius",
    type: "number",
    default: "120",
    description: "Radius in CSS pixels of the interactive pointer ripple.",
  },
  { name: "fps", type: "number", default: "20", description: "Frame rate; the texture is deliberately slow." },
  { name: "hue", type: "number", description: "OKLCH hue overriding the accent." },
  { name: "opacity", type: "number", default: "0.5", description: "Opacity at texture 1, × --texture-gain × gain." },
  { name: "gain", type: "number", default: "1", description: "This call site's multiplier on the Texture dial." },
  {
    name: "shape",
    type: '"full" | "soft" | "edges" | "corner" | "band" | "side-left" | "side-right"',
    default: '"full"',
    description: "Mask: where the texture may show.",
  },
];
