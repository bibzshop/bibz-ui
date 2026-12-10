/** The package's declarations let a strict consumer pass `undefined` to an optional prop. */
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const { patch } = await import(
  /* @vite-ignore */ join(import.meta.dirname, "../packages/ui/scripts/optional-undefined.mjs")
);

describe("optional-undefined", () => {
  it("widens optional properties, parenthesising function types", () => {
    const dts =
      "interface P {\n    tone?: Tone;\n    onOpen?: (open: boolean) => void;\n    a?: string | undefined;\n    b: string;\n}\n";
    expect(patch(dts)).toBe(
      "interface P {\n    tone?: Tone | undefined;\n    onOpen?: ((open: boolean) => void) | undefined;\n    a?: string | undefined;\n    b: string;\n}\n",
    );
  });

  it("leaves optional parameters alone", () => {
    const dts = "declare function f(mode?: Mode): void;\n";
    expect(patch(dts)).toBe(dts);
  });
});
