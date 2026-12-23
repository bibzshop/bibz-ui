/** The WebGL2 renderer: the shader of `shader.ts`, run by the page's one context (`fx-core/shader.ts`). */
import { PATTERN_INDEX } from "@/registry/fx/lib/dither-kit/core";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { paintShader } from "@/registry/fx/lib/fx-core/shader";
import type { DitherBackend, DitherFrame } from "./backend";
import { workWeight } from "./fields";
import { FRAGMENT_SOURCE } from "./shader";

const MODE_INDEX = { ambient: 0, embers: 1, scan: 2, noise: 3 } as const;

/** The renderer, or `null` without WebGL2: the canvas is a plain 2D one either way. */
export function createWebglBackend(canvas: HTMLCanvasElement): DitherBackend | null {
  const ctx = canvas.getContext("2d");
  // A cell of 1 px on an empty box: enough to know the shader compiles.
  if (!ctx || !paintShader(ctx, FRAGMENT_SOURCE, { uA: [1, 1, 0, 1], uB: [1, 0, 0, 0] })) return null;
  let dpr = 1;

  return {
    kind: "webgl",
    resize(cssWidth, cssHeight, ratio) {
      dpr = ratio;
      canvas.width = Math.max(1, Math.round(cssWidth * ratio));
      canvas.height = Math.max(1, Math.round(cssHeight * ratio));
    },
    draw(frame: DitherFrame) {
      const { zone, ink, hot } = frame;
      paintShader(ctx, FRAGMENT_SOURCE, {
        uA: [frame.width, frame.height, frame.time, dpr],
        uB: [frame.cell, frame.gain, frame.activity, MODE_INDEX[frame.mode]],
        uC: [frame.levels, PATTERN_INDEX[frame.pattern], frame.glow, workWeight(frame.activity)],
        uD: [frame.attention, T.ambient.pulseRate, frame.zoneFloor, 0],
        uZone: zone ? [zone.x0, zone.y0, zone.x1, zone.y1] : [0, 0, 0, 0],
        uInk: ink,
        uHot: hot,
      });
    },
    clear: () => ctx.clearRect(0, 0, canvas.width, canvas.height),
    dispose() {},
  };
}
