import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentMascot } from "./agent-mascot";
import { botBadgeCacheSize, clearBotBadgeCache, renderBotBadge } from "./badge";
import { BotController, botFps } from "./controller";
import { drawBotImage } from "./draw";
import { makeBotPalette, readBotPalette } from "./palette";
import { randomBotLook, seededRng } from "./random";
import { botFingerprint, botShowcase, renderBotFrame, renderFrozenBot } from "./raster";
import { BotScheduler } from "./scheduler";
import {
  BOT_MOODS,
  BOT_PART_NAMES,
  BOT_PARTS,
  type BotLook,
  DEFAULT_BOT_LOOK,
  DEFAULT_MENTOR_LOOK,
  readBotLook,
} from "./types";

const T0 = 1000.6;
const frame = (look: BotLook, mood: (typeof BOT_MOODS)[number] = "idle") =>
  renderFrozenBot({ look, mood, frozen: T0, framing: "stage" });

describe("raster", () => {
  it("is deterministic", () => {
    for (const mood of BOT_MOODS) {
      expect(botFingerprint(frame(DEFAULT_BOT_LOOK, mood))).toBe(botFingerprint(frame(DEFAULT_BOT_LOOK, mood)));
    }
  });

  it("each mood draws something different", () => {
    const prints = BOT_MOODS.map((m) =>
      botFingerprint(renderFrozenBot({ look: DEFAULT_BOT_LOOK, mood: m, frozen: true })),
    );
    expect(new Set(prints).size).toBe(BOT_MOODS.length);
  });

  it("the two work modes differ", () => {
    const a = renderFrozenBot({
      look: DEFAULT_BOT_LOOK,
      mood: "working",
      work: "thinking",
      frozen: true,
    });
    const b = renderFrozenBot({
      look: DEFAULT_BOT_LOOK,
      mood: "working",
      work: "typing",
      frozen: true,
    });
    expect(botFingerprint(a)).not.toBe(botFingerprint(b));
  });

  for (const part of BOT_PART_NAMES) {
    if (part === "dots" || part === "trait") continue; // dots: at drawing time; tics: below
    it(`each value of "${part}" draws something other than its neighbour`, () => {
      const values = BOT_PARTS[part] as readonly string[];
      const prints = values.map((v) =>
        botFingerprint(
          renderFrozenBot({
            look: { ...DEFAULT_BOT_LOOK, [part]: v } as BotLook,
            mood: "idle",
            frozen: T0,
            framing: "stage",
          }),
        ),
      );
      prints.forEach((p, i) => {
        if (i > 0) expect(p, `${part}: ${values[i - 1]} / ${values[i]}`).not.toBe(prints[i - 1]);
      });
    });
  }

  it("each tic changes the frame at some point of its cycle", () => {
    const at = (trait: string, t: number) =>
      botFingerprint(
        renderFrozenBot({
          look: { ...DEFAULT_BOT_LOOK, trait } as BotLook,
          mood: "idle",
          frozen: t,
          framing: "stage",
        }),
      );
    for (const trait of BOT_PARTS.trait.filter((x) => x !== "none")) {
      const moments = Array.from({ length: 80 }, (_, i) => T0 + i * 0.1);
      expect(
        moments.some((t) => at(trait, t) !== at("none", t)),
        trait,
      ).toBe(true);
    }
  });

  it("renders cells in the 47 × 27 grid", () => {
    const img = frame(DEFAULT_BOT_LOOK);
    expect(img.grid.cols).toBe(47);
    expect(img.grid.rows).toBe(27);
    expect(img.grid.level.some((v) => v > 0)).toBe(true);
  });

  it("head framing keeps 27 columns", () => {
    const head = renderBotFrame({ look: DEFAULT_BOT_LOOK, mood: "idle", t: T0, framing: "head" });
    expect(botFingerprint(head)).not.toBe(botFingerprint(frame(DEFAULT_BOT_LOOK)));
  });

  it("the telling instant is stable", () => {
    expect(botShowcase("listening").level).toBe(0.65);
  });
});

describe("random", () => {
  it("is reproducible for a seed and only yields allowed values", () => {
    const a = randomBotLook(seededRng(5));
    expect(randomBotLook(seededRng(5))).toEqual(a);
    for (const n of BOT_PART_NAMES) expect(BOT_PARTS[n] as readonly string[]).toContain(a[n]);
  });
});

// happy-dom has no 2D canvas nor a controllable rAF.
interface Env {
  raf: ReturnType<typeof vi.fn>;
  caf: ReturnType<typeof vi.fn>;
  fills: ReturnType<typeof vi.fn>;
  io: ((v: boolean) => void)[];
}
let env: Env;

beforeEach(() => {
  const fills = vi.fn();
  const ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    rect: vi.fn(),
    closePath: vi.fn(),
    fill: fills,
    fillStyle: "",
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
  let id = 0;
  env = { raf: vi.fn(() => ++id), caf: vi.fn(), fills, io: [] };
  vi.stubGlobal("requestAnimationFrame", env.raf);
  vi.stubGlobal("cancelAnimationFrame", env.caf);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: IntersectionObserverCallback) {
        env.io.push((v) => cb([{ isIntersecting: v } as IntersectionObserverEntry], this as never));
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearBotBadgeCache();
  document.documentElement.removeAttribute("data-motion");
});

const props = (over: object = {}) => ({
  look: DEFAULT_BOT_LOOK,
  mood: "idle" as const,
  work: "typing" as const,
  size: 54,
  framing: "stage" as const,
  frozen: undefined,
  seed: 0,
  background: false,
  ...over,
});

describe("shared loop", () => {
  it("a render change redraws the still frame", () => {
    const c = new BotController(document.createElement("canvas"));
    c.update(props({ frozen: true }));
    const before = c.drawCount;
    c.update(props({ frozen: true }));
    expect(c.drawCount).toBe(before);
    c.update(props({ frozen: true, render: "pixel" }));
    expect(c.drawCount).toBe(before + 1);
    c.dispose();
  });

  it("starts no loop for a frozen mascot", () => {
    const c = new BotController(document.createElement("canvas"));
    env.io[0]?.(true);
    c.update(props({ frozen: true }));
    expect(env.raf).not.toHaveBeenCalled();
    expect(c.drawCount).toBe(1);
    c.dispose();
  });

  it("starts no loop without motion (none)", () => {
    document.documentElement.setAttribute("data-motion", "none");
    const c = new BotController(document.createElement("canvas"));
    env.io[0]?.(true);
    c.update(props());
    expect(env.raf).not.toHaveBeenCalled();
    expect(c.drawCount).toBe(1);
    c.dispose();
  });

  it("draws nothing while out of view", () => {
    const c = new BotController(document.createElement("canvas"));
    c.update(props());
    expect(c.drawCount).toBe(0);
    expect(env.raf).not.toHaveBeenCalled();
    c.dispose();
  });

  it("starts with the first visible mascot and stops with the last", () => {
    const a = new BotController(document.createElement("canvas"));
    const b = new BotController(document.createElement("canvas"));
    a.update(props());
    b.update(props());
    env.io[0]?.(true);
    env.io[1]?.(true);
    expect(env.raf).toHaveBeenCalledTimes(1); // one loop for two mascots
    env.io[0]?.(false);
    expect(env.caf).not.toHaveBeenCalled();
    env.io[1]?.(false);
    expect(env.caf).toHaveBeenCalledTimes(1);
    a.dispose();
    b.dispose();
  });

  it("stops on unmount", () => {
    const { unmount } = render(<AgentMascot look={DEFAULT_BOT_LOOK} mood="idle" />);
    env.io[0]?.(true);
    expect(env.raf).toHaveBeenCalled();
    unmount();
    expect(env.caf).toHaveBeenCalled();
  });

  it("the scheduler asks for nothing in a hidden tab", () => {
    const s = new BotScheduler();
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    s.add({}, { fps: () => 10, draw: () => {} });
    expect(s.running).toBe(false);
    s.remove({});
  });

  it("the scheduler does not wake on every vsync and sleeps without focus", () => {
    // Only timers are faked: a full `useFakeTimers()` would keep the `beforeEach` fake rAF as the
    // original and restore it on `useRealTimers`, leaving a dead rAF to later files.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const frames: Array<(t: number) => void> = [];
    vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const focus = vi.spyOn(document, "hasFocus").mockReturnValue(true);
    const s = new BotScheduler();
    const draw = vi.fn();
    const key = {};
    s.add(key, { fps: (focused) => (focused ? 10 : 0), draw });
    frames.shift()?.(1000);
    expect(draw).toHaveBeenCalledTimes(1);
    // 100 ms interval: a timer, not a rAF per vsync.
    expect(frames).toHaveLength(0);
    vi.advanceTimersByTime(100);
    expect(frames).toHaveLength(1);
    // Unfocused: no more wake-ups.
    focus.mockReturnValue(false);
    frames.shift()?.(1100);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(s.running).toBe(false);
    s.remove(key);
    vi.unstubAllGlobals();
    vi.useRealTimers();
    focus.mockRestore();
  });

  it("frame rates", () => {
    const f = (mood: Parameters<typeof botFps>[0]["mood"], focused = true, motion = "full" as const) =>
      botFps({ mood, framing: "stage", focused, motion });
    expect(f("working")).toBe(20);
    expect(f("idle")).toBe(10);
    expect(f("sleeping")).toBe(6);
    expect(f("idle", false)).toBe(0);
    expect(f("working", true, "reduced" as never)).toBe(4);
  });
});

describe("<AgentMascot>", () => {
  it("is an accessible image with a label, decorative without", () => {
    const { container, rerender } = render(<AgentMascot look={DEFAULT_BOT_LOOK} mood="idle" label="Bot" frozen />);
    expect(container.querySelector("canvas")?.getAttribute("role")).toBe("img");
    rerender(<AgentMascot look={DEFAULT_BOT_LOOK} mood="idle" frozen />);
    expect(container.querySelector("canvas")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("composes: data-slot, className and canvas props", () => {
    const { container } = render(
      <AgentMascot look={DEFAULT_BOT_LOOK} mood="idle" frozen className="size-8" id="m" title="Mascot" />,
    );
    const canvas = container.querySelector("canvas");
    expect(canvas?.dataset.slot).toBe("agent-mascot");
    expect(canvas?.classList.contains("size-8")).toBe(true);
    expect(canvas?.id).toBe("m");
    expect(canvas?.title).toBe("Mascot");
  });
});

describe("colours and looks", () => {
  it("the colors prop wins, a preset replaces the theme accent", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const red = readBotPalette(host, "accent", { accent: "rgb(255, 0, 0)", ink: "rgb(255 255 255)" });
    expect(red.tints[0]).toEqual([1, 0, 0, 1]);
    expect(red.ink).toEqual([1, 1, 1, 1]);
    const cobalt = readBotPalette(host, "cobalt");
    expect(cobalt.tints[0]?.map((v) => Math.round(v * 255))).toEqual([0x4d, 0x94, 0xff, 255]);
    expect(readBotPalette(host, "cobalt", { accent: "rgb(255, 0, 0)" }).tints[0]).toEqual([1, 0, 0, 1]);
    host.remove();
  });

  it("reads a stored look leniently", () => {
    expect(readBotLook({ head: "tv", eyes: "nope", color: "jade" })).toEqual({
      ...DEFAULT_BOT_LOOK,
      head: "tv",
      color: "jade",
    });
    expect(readBotLook(null, DEFAULT_MENTOR_LOOK)).toEqual(DEFAULT_MENTOR_LOOK);
  });
});

describe("drawing and badges", () => {
  const palette = makeBotPalette({
    accent: [1, 0.4, 0.1, 1],
    hot: [1, 0.6, 0.3, 1],
    ink: [1, 1, 1, 1],
    faint: [0.5, 0.5, 0.5, 1],
    amber: [1, 0.8, 0.3, 1],
    red: [1, 0.3, 0.3, 1],
    water: [0.4, 0.7, 1, 1],
    leaf: [0.4, 0.8, 0.5, 1],
  });

  it("draws dots", () => {
    const ctx = document.createElement("canvas").getContext("2d") as never;
    drawBotImage(ctx, frame(DEFAULT_BOT_LOOK), { width: 100, height: 60, palette });
    expect(env.fills).toHaveBeenCalled();
  });

  it("caches badges by (look, mood, size, palette)", () => {
    const o = { look: DEFAULT_BOT_LOOK, mood: "idle" as const, size: 28, palette };
    const a = renderBotBadge(o);
    expect(renderBotBadge(o)).toBe(a);
    expect(renderBotBadge({ ...o, mood: "error" })).not.toBe(a);
    expect(renderBotBadge({ ...o, size: 54 })).not.toBe(a);
    expect(botBadgeCacheSize()).toBe(3);
  });

  it("a theme change on <html> clears the badge cache while a mascot is mounted", async () => {
    render(<AgentMascot look={DEFAULT_BOT_LOOK} mood="idle" frozen />);
    renderBotBadge({ look: DEFAULT_BOT_LOOK, mood: "idle", size: 28, palette });
    expect(botBadgeCacheSize()).toBe(1);
    document.documentElement.classList.add("dark");
    await new Promise((r) => setTimeout(r, 0));
    document.documentElement.classList.remove("dark");
    expect(botBadgeCacheSize()).toBe(0);
  });
});
