import { Layers, Rocket, Sparkles, Zap } from "@/registry/core/lib/icons";
import { Draw } from "@/registry/motion/ui/draw";

import { Replay } from "./shared/replay";

export default function DrawDemo() {
  return (
    <Replay>
      <Draw className="text-foreground">
        <svg
          viewBox="0 0 240 80"
          className="w-full max-w-80"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          aria-label="A signature"
        >
          <path d="M10 55 C 30 10, 45 10, 50 50 S 70 70, 85 35 S 105 10, 110 45 S 125 70, 140 40" />
          <path d="M150 50 C 160 20, 175 20, 172 48 C 170 70, 195 60, 200 35 L 205 55" />
          <path d="M20 68 L 225 64" strokeWidth="1.5" />
        </svg>
      </Draw>
    </Replay>
  );
}

export const variants = {
  Icons: () => (
    <Replay>
      <Draw className="gap-6 text-primary [&_svg]:size-12" stagger={120}>
        <Rocket />
        <Sparkles />
        <Layers />
        <Zap />
      </Draw>
    </Replay>
  ),
  Loop: () => (
    <Draw loop className="text-muted-foreground [&_svg]:size-16">
      <Sparkles />
    </Draw>
  ),
};

export const props = [
  { name: "children", type: "ReactNode", description: "An SVG, an icon, several icons." },
  { name: "duration", type: "number", description: "ms per stroke. Default: the style's slower duration × 2.5." },
  { name: "stagger", type: "number", description: "ms between strokes. Default: 30% of the duration." },
  { name: "delay", type: "number", default: "0" },
  { name: "trigger", type: '"mount" | "view"', default: '"mount"' },
  { name: "once", type: "boolean", default: "true" },
  { name: "loop", type: "boolean", default: "false", description: "Draw, then erase, forever." },
  { name: "selector", type: "string", default: '"path, line, polyline, polygon, circle, ellipse, rect"' },
];
