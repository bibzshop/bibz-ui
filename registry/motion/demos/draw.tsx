import { Layers, Rocket, Sparkles, Zap } from "@/registry/core/lib/icons";
import { Draw } from "@/registry/motion/ui/draw";

import { Replay } from "./shared/replay";

export default function DrawDemo() {
  return (
    <Replay>
      <div className="flex w-full max-w-md flex-col rounded-(--card-radius) border border-line bg-surface-raised p-6 shadow-(--card-shadow)">
        <div className="text-sm text-muted-foreground">Signed by Mara Olsen</div>
        <Draw className="mt-2 w-full border-b border-line-strong pb-2" stagger={260}>
          <svg
            viewBox="0 0 300 96"
            className="w-full"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            role="img"
            aria-label="Signature"
          >
            <path d="M14 78 C22 48 30 22 38 16 C44 12 42 34 40 56 C50 34 62 14 68 18 C73 22 64 50 62 74 C70 60 82 48 90 54 C95 60 80 78 78 70 C78 60 94 50 96 56 C97 64 96 74 104 70 C112 64 114 54 120 54 C124 56 116 70 122 72 C130 72 138 52 146 54 C150 58 134 78 134 68 C136 58 152 50 152 58 C152 68 154 74 164 66" />
            <path d="M196 24 C172 28 166 66 186 70 C210 72 218 26 196 24 C188 24 190 38 206 36 C220 34 228 18 230 14 C224 38 220 62 226 68 C234 72 244 58 248 52 C240 56 238 72 246 70 C254 68 258 54 264 56 C266 60 262 68 268 70 C274 70 280 62 288 58" />
          </svg>
        </Draw>
        <div className="mt-3 text-sm tabular-nums">December 8, 2026</div>
      </div>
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
  { name: "duration", type: "number", description: "ms per stroke. Default: the style's slower duration × 1.6." },
  { name: "stagger", type: "number", description: "ms between strokes. Default: 20% of the duration." },
  { name: "delay", type: "number", default: "0" },
  { name: "trigger", type: '"mount" | "view"', default: '"mount"' },
  { name: "once", type: "boolean", default: "true" },
  { name: "loop", type: "boolean", default: "false", description: "Draw, then erase, forever." },
  { name: "selector", type: "string", default: '"path, line, polyline, polygon, circle, ellipse, rect"' },
];
