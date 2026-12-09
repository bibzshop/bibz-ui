import { describe, expect, it, vi } from "vitest";
import { botBadgeKey } from "./badge";
import type { BotContext } from "./draw";
import { drawBotImage } from "./draw";
import { makeBotPalette } from "./palette";
import { renderFrozenBot } from "./raster";
import { BOT_RENDERS } from "./render-style";
import { BOT_MOODS, DEFAULT_BOT_LOOK } from "./types";

const palette = makeBotPalette({
  accent: [1, 0.45, 0.13, 1],
  hot: [1, 0.6, 0.3, 1],
  ink: [1, 1, 1, 1],
  faint: [0.5, 0.5, 0.5, 1],
  amber: [1, 0.8, 0.3, 1],
  red: [1, 0.3, 0.3, 1],
  water: [0.4, 0.7, 1, 1],
  leaf: [0.4, 0.8, 0.5, 1],
});

/** A 2D context that records every call: what was drawn, in what order, with which style. */
function fakeContext() {
  const log: string[] = [];
  let fills = 0;
  const rec =
    (name: string) =>
    (...args: unknown[]) =>
      log.push(`${name}(${args.map((a) => (typeof a === "number" ? a.toFixed(2) : String(a))).join(",")})`);
  const ctx = {
    beginPath: rec("beginPath"),
    moveTo: rec("moveTo"),
    lineTo: rec("lineTo"),
    arc: rec("arc"),
    rect: rec("rect"),
    closePath: rec("closePath"),
    clearRect: rec("clearRect"),
    stroke: rec("stroke"),
    fill: () => {
      fills += 1;
      log.push(`fill(${String(ctx.fillStyle)})`);
    },
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillStyle: "" as unknown,
    strokeStyle: "" as unknown,
    lineWidth: 1,
    lineJoin: "miter",
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
  };
  return { ctx: ctx as unknown as BotContext, log, fills: () => fills, raw: ctx };
}

const image = (mood: (typeof BOT_MOODS)[number] = "working") =>
  renderFrozenBot({ look: DEFAULT_BOT_LOOK, mood, frozen: true, framing: "stage" });

const draw = (render: (typeof BOT_RENDERS)[number], t?: number, mood?: (typeof BOT_MOODS)[number]) => {
  const f = fakeContext();
  drawBotImage(f.ctx, image(mood), {
    width: 120,
    height: 70,
    palette,
    render,
    seed: 3,
    background: true,
    ...(t === undefined ? {} : { t }),
  });
  return f;
};

describe("render styles", () => {
  for (const render of BOT_RENDERS) {
    describe(render, () => {
      it("draws something for every mood", () => {
        for (const mood of BOT_MOODS) expect(draw(render, undefined, mood).fills(), mood).toBeGreaterThan(0);
      });

      it("without a clock (reduced motion, badges) the frame is still", () => {
        expect(draw(render).log).toEqual(draw(render).log);
      });

      it("leaves the context as it found it", () => {
        const f = draw(render, 12.3);
        expect(f.raw.globalAlpha).toBe(1);
        expect(f.raw.globalCompositeOperation).toBe("source-over");
      });

      it("reads only palette colours", () => {
        const styles = draw(render, 4.2)
          .log.filter((l) => l.startsWith("fill(rgb"))
          .map((l) => l.slice(5, -1));
        for (const s of styles) expect(s).toMatch(/^rgb\(\d+ \d+ \d+ \/ [\d.]+\)$/);
      });
    });
  }

  it("dots is the original renderer: no clock, no change", () => {
    expect(draw("dots", 1).log).toEqual(draw("dots", 99).log);
  });

  for (const render of ["dither", "morph", "lowpoly", "crt"] as const) {
    it(`${render} lives on its own clock when motion is allowed`, () => {
      const frames = [0.1, 0.7, 1.9, 3.3, 5.05].map((t) => draw(render, t).log.join(";"));
      expect(new Set(frames).size).toBeGreaterThan(1);
    });
  }

  it("each render draws differently", () => {
    const prints = BOT_RENDERS.map((r) => draw(r).log.join(";"));
    expect(new Set(prints).size).toBe(BOT_RENDERS.length);
  });

  it("the badge cache key tells renders apart", () => {
    const keys = BOT_RENDERS.map((render) =>
      botBadgeKey({ look: DEFAULT_BOT_LOOK, mood: "idle", size: 28, palette, render }),
    );
    expect(new Set(keys).size).toBe(BOT_RENDERS.length);
    expect(botBadgeKey({ look: DEFAULT_BOT_LOOK, mood: "idle", size: 28, palette })).toBe(keys[0]);
  });
});
