/**
 * The skill's recipes (`tests/recipes/*.tsx`, published as
 * `skills/bibz-ui/recipes.md`) render without a React error, so what an agent
 * copies is known to work.
 */
import { cleanup, render } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const recipes = import.meta.glob<{ default: ComponentType }>("./recipes/*.tsx");

afterEach(cleanup);

describe.each(Object.keys(recipes).sort())("%s", (path) => {
  it("renders", async () => {
    const mod = await recipes[path]?.();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const Recipe = mod!.default;
      const { container } = render(<Recipe />);
      expect(container.innerHTML.length).toBeGreaterThan(0);
      expect(errors.mock.calls.map((c) => String(c[0]))).toEqual([]);
    } finally {
      errors.mockRestore();
    }
  });
});
