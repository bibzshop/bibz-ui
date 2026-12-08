/**
 * The Anime.js bridge: role parsing into Anime.js units, reduced motion
 * settling animations at their end state, and the scope being reverted.
 */
import { act, cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { createMotionPreset } from "@/registry/core/lib/motion";
import { type AnimeContext, animeEnv, toAnimeEase, toMotionRoles, useAnime } from "@/registry/motion/lib/anime";

const flush = () => act(async () => {});

afterEach(() => {
  cleanup();
  animeEnv.instant = true;
  document.documentElement.removeAttribute("data-motion");
});

describe("toMotionRoles", () => {
  it("converts the defaults to milliseconds, px and Anime.js easings", () => {
    const roles = toMotionRoles(createMotionPreset());
    expect(roles.duration).toEqual({ instant: 100, fast: 150, base: 200, slow: 300, slower: 450 });
    expect(roles.stagger).toBe(50);
    expect(roles.distance).toBe(8);
    expect(typeof roles.ease.enter).toBe("function");
    expect(roles.reduced).toBe(false);
  });

  it("follows a style's own roles, steps() included", () => {
    const roles = toMotionRoles(
      createMotionPreset({
        "--motion-duration-slower": "0.6s",
        "--motion-stagger": "80ms",
        "--motion-distance": "1rem",
        "--motion-ease-enter": "steps(4, end)",
        "--motion-ease-spring": "steps(3, end)",
      }),
    );
    expect(roles.duration.slower).toBe(600);
    expect(roles.stagger).toBe(80);
    expect(roles.distance).toBe(16);
    const enter = roles.ease.enter as (t: number) => number;
    expect([0.1, 0.3, 0.6, 1].map(enter)).toEqual([0, 0.25, 0.5, 1]);
    // A stepped style gets its stepped curve instead of a real spring.
    expect(roles.spring()).toBe(roles.ease.spring);
  });

  it("maps cubic-bezier to a function that keeps its end points", () => {
    const ease = toAnimeEase([0.16, 1, 0.3, 1]) as (t: number) => number;
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeGreaterThan(0.9);
  });

  it("clamps travel and stagger under reduced motion", () => {
    const roles = toMotionRoles(createMotionPreset({}, { reduced: true }));
    expect(roles.distance).toBe(0);
    expect(roles.stagger).toBe(0);
    expect(roles.reduced).toBe(true);
  });
});

function Probe({ setup }: { setup: (ctx: AnimeContext<HTMLDivElement>) => undefined | (() => void) }) {
  const ref = useAnime<HTMLDivElement>(setup, []);
  return createElement("div", { ref }, createElement("span", { "data-target": "" }, "x"));
}

const target = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-target]")!;

describe("useAnime", () => {
  const rise = (ctx: AnimeContext<HTMLDivElement>) => {
    ctx.animate(target(ctx.root), { opacity: [0, 1], translateY: [24, 0], duration: 5000 });
    return undefined;
  };

  it("sets the first frame before paint when animating", () => {
    animeEnv.instant = false;
    const { container } = render(createElement(Probe, { setup: rise }));
    expect(target(container).style.opacity).toBe("0");
    expect(target(container).style.transform).toContain("translateY(24px)");
  });

  it("settles at the end state under data-motion=reduced", async () => {
    animeEnv.instant = false;
    document.documentElement.setAttribute("data-motion", "reduced");
    const { container } = render(createElement(Probe, { setup: rise }));
    await flush();
    expect(target(container).style.opacity).toBe("1");
    expect(target(container).style.transform).toContain("translateY(0px)");
  });

  it("settles at the end state where nothing is painted (the test environment)", async () => {
    const { container } = render(createElement(Probe, { setup: rise }));
    await flush();
    expect(target(container).style.opacity).toBe("1");
  });

  it("leaves skipped decoration untouched under reduced motion", async () => {
    const { container } = render(
      createElement(Probe, {
        setup: (ctx) => {
          ctx.animate(target(ctx.root), { opacity: [0.2, 1], loop: true }, { reduced: "skip" });
          return undefined;
        },
      }),
    );
    await flush();
    expect(target(container).style.opacity).toBe("");
  });

  it("gives no animatable and no view callback under reduced motion", async () => {
    let animatable: unknown = "unset";
    let entered = false;
    render(
      createElement(Probe, {
        setup: (ctx) => {
          animatable = ctx.animatable(ctx.root, { x: 100 });
          ctx.onView(() => {
            entered = true;
          });
          return undefined;
        },
      }),
    );
    await flush();
    expect(animatable).toBeNull();
    expect(entered).toBe(false);
  });

  it("reverts inline styles and runs the setup's cleanup on unmount", () => {
    animeEnv.instant = false;
    let cleaned = false;
    const { container, unmount } = render(
      createElement(Probe, {
        setup: (ctx) => {
          rise(ctx);
          return () => {
            cleaned = true;
          };
        },
      }),
    );
    const el = target(container);
    expect(el.getAttribute("style")).not.toBeNull();
    unmount();
    expect(cleaned).toBe(true);
    expect(el.getAttribute("style") ?? "").toBe("");
  });
});
