/**
 * Every demo renders without throwing and without a React error: the default
 * export and each variant, for every `registry/<family>/demos/<item>.tsx`.
 * A demo must also belong to a registry item of the same name. Each runs once per
 * primitive library (docs/primitives.md): the Vite plugin resolves twins for the
 * `?primitives=` imports.
 */
import { cleanup, render } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

type Demo = { default: ComponentType; variants?: Record<string, ComponentType> };
const demos = import.meta.glob<Demo>("../registry/*/demos/*.tsx");
const LIBRARIES = {
  radix: demos,
  "base-ui": import.meta.glob<Demo>("../registry/*/demos/*.tsx", { query: "?primitives=base-ui" }),
  "ui-sdk": import.meta.glob<Demo>("../registry/*/demos/*.tsx", { query: "?primitives=ui-sdk" }),
};
const loader = (lib: keyof typeof LIBRARIES, path: string) => LIBRARIES[lib][path];
const registries = import.meta.glob<{ items: { name: string }[] }>("../registry/*/registry.json", {
  eager: true,
  import: "default",
});
const names = new Set(Object.values(registries).flatMap((r) => r.items.map((i) => i.name)));

afterEach(cleanup);

describe.each(Object.keys(demos).sort())("%s", (path) => {
  it("matches a registry item", () => {
    const name =
      path
        .split("/")
        .at(-1)
        ?.replace(/\.tsx$/, "") ?? "";
    expect(names.has(name), `no registry item named "${name}"`).toBe(true);
  });

  it.each(Object.keys(LIBRARIES) as (keyof typeof LIBRARIES)[])(
    "renders the demo and every variant on %s",
    async (lib) => {
      const mod = await loader(lib, path)?.();
      expect(mod?.default, "a demo needs a default export").toBeTypeOf("function");
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const all = { default: mod!.default, ...(mod!.variants ?? {}) };
        for (const [label, Demo] of Object.entries(all)) {
          const { container, unmount } = render(<Demo />);
          expect(container.innerHTML.length, `${label} rendered nothing`).toBeGreaterThan(0);
          unmount();
        }
        expect(errors.mock.calls.map((c) => String(c[0]))).toEqual([]);
      } finally {
        errors.mockRestore();
      }
    },
  );
});
