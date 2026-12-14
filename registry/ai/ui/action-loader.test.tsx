import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  ActionLoader,
  ditherField,
  isLoaderDone,
  LOADER_ACTIONS,
  LOADER_SPRITES,
  LOADER_VARIANTS,
} from "./action-loader";

afterEach(cleanup);

const glyph = (c: HTMLElement) => c.querySelector("[data-slot=action-loader-glyph]") as HTMLElement;

describe("ActionLoader", () => {
  it("renders every action in every variant", () => {
    for (const variant of LOADER_VARIANTS) {
      for (const action of LOADER_ACTIONS) {
        const { container, unmount } = render(<ActionLoader action={action} variant={variant} size="lg" />);
        const root = container.querySelector("[data-slot=action-loader]") as HTMLElement;
        expect(root.dataset.action).toBe(action);
        expect(root.dataset.variant).toBe(variant);
        expect(glyph(container).querySelector("svg, canvas, span"), `${variant}/${action}`).not.toBeNull();
        unmount();
      }
    }
  });

  it("the glyph is decorative; a label makes it a status", () => {
    const bare = render(<ActionLoader />);
    expect(glyph(bare.container).getAttribute("aria-hidden")).toBe("true");
    expect(bare.queryByRole("status")).toBeNull();
    bare.unmount();
    const labelled = render(<ActionLoader label="Reading 3 files" />);
    expect(labelled.getByRole("status").textContent).toContain("Reading 3 files");
  });

  it("auto tone follows the action, an explicit tone wins", () => {
    const tone = (props: Parameters<typeof ActionLoader>[0]) => {
      const { container, unmount } = render(<ActionLoader {...props} />);
      const cls = glyph(container).className;
      unmount();
      return cls;
    };
    expect(tone({ action: "tool" })).toContain("text-primary");
    expect(tone({ action: "success" })).toContain("text-success");
    expect(tone({ action: "error" })).toContain("text-destructive");
    expect(tone({ action: "error", tone: "muted" })).toContain("text-muted-foreground");
  });

  it("shimmers a running label, holds a finished one still", () => {
    const running = render(<ActionLoader action="write" label="Writing" />);
    expect(running.container.querySelector("[data-slot=action-loader-label]")?.className).toContain(
      "text-muted-foreground",
    );
    expect(running.container.querySelector("[data-slot=action-loader-label] span")).not.toBeNull();
    running.unmount();
    const done = render(<ActionLoader action="success" label="Done" />);
    const label = done.container.querySelector("[data-slot=action-loader-label]") as HTMLElement;
    expect(label.className).toContain("text-foreground");
    expect(label.textContent).toBe("Done");
  });

  it("composes: className and span props pass through", () => {
    const { container } = render(<ActionLoader className="ml-2" id="run" title="Agent" />);
    const root = container.querySelector("[data-slot=action-loader]") as HTMLElement;
    expect(root.className).toContain("ml-2");
    expect(root.id).toBe("run");
  });

  it("ships its keyframes with a reduced-motion rule", () => {
    render(<ActionLoader />);
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("");
    expect(css).toContain("@keyframes bal-pulse");
    expect(css).toContain("prefers-reduced-motion:reduce");
  });

  it("a still sprite shows the first frame of a loop and the last of a one-shot", () => {
    for (const action of ["tool", "success"] as const) {
      const { container, unmount } = render(<ActionLoader action={action} variant="pixel" />);
      const frames = [...container.querySelectorAll("svg > g")] as SVGGElement[];
      const shown = frames.map((g) => g.style.opacity);
      expect(shown.filter((o) => o === "1")).toHaveLength(1);
      expect(shown.indexOf("1")).toBe(isLoaderDone(action) ? frames.length - 1 : 0);
      unmount();
    }
  });
});

describe("sprites and fields", () => {
  it("every sprite frame is 8 × 8", () => {
    for (const action of LOADER_ACTIONS) {
      for (const frame of LOADER_SPRITES[action].frames) {
        expect(frame).toHaveLength(8);
        for (const row of frame) expect(row, action).toHaveLength(8);
      }
    }
  });

  const lit = (action: (typeof LOADER_ACTIONS)[number], t: number) => {
    let n = 0;
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 10; x++) n += ditherField(action, (x + 0.5) / 5 - 1, (y + 0.5) / 5 - 1, t) > 0.5 ? 1 : 0;
    }
    return n;
  };

  it("running fields move over time", () => {
    for (const action of ["think", "tool", "write", "search"] as const) {
      const prints = [0, 0.3, 0.9, 1.7].map((t) =>
        Array.from({ length: 64 }, (_, k) =>
          ditherField(action, (k % 8) / 4 - 0.9, Math.floor(k / 8) / 4 - 0.9, t),
        ).join(),
      );
      expect(new Set(prints).size, action).toBeGreaterThan(1);
    }
  });

  it("success and error end on a held shape: a disc with a mark carved out", () => {
    for (const action of ["success", "error"] as const) {
      expect(lit(action, 9)).toBeGreaterThan(20);
      expect(lit(action, 9)).toBe(lit(action, 30));
      // The mark is carved: the centre region is not a full disc.
      expect(lit(action, 9)).toBeLessThan(80);
    }
  });
});
