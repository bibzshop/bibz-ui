import { afterEach, describe, expect, it, vi } from "vitest";
import { allIconSets } from "../registry/core/lib/icons/icon-sets";
import { ICON_NAMES } from "../registry/core/lib/icons/icons";
import {
  getIconAppearance,
  getIconSetStatus,
  ICON_RETRY_DELAYS,
  type IconTable,
  registerIconSets,
  requestIcon,
  resetIconAppearance,
  setIconAppearance,
} from "../registry/core/lib/icons/store";

const load = async (set: keyof typeof allIconSets) => {
  const source = allIconSets[set];
  const core = await source.core();
  const chunks = await Promise.all(
    Object.entries(source.chunks ?? {}).map(async ([id, loader]) => [id, await loader()] as const),
  );
  return { source, core, chunks };
};

describe("icon sets", () => {
  it("cover every Lucide icon", () => {
    expect(ICON_NAMES.length).toBeGreaterThan(2000);
  });

  for (const set of Object.keys(allIconSets) as (keyof typeof allIconSets)[]) {
    it(`${set}: chunks hold known names, in their letter range, once`, async () => {
      const known = new Set<string>(ICON_NAMES);
      const { source, core, chunks } = await load(set);
      const seen = new Set(Object.keys(core));
      for (const [id, table] of chunks) {
        for (const name of Object.keys(table)) {
          const c = name[0]?.toLowerCase() ?? "";
          expect(c >= (id.at(0) ?? "") && c <= (id.at(-1) ?? ""), `${name} in ${id}`).toBe(true);
          expect(seen.has(name), `${name} twice`).toBe(false);
          seen.add(name);
        }
      }
      for (const name of seen) expect(known.has(name), name).toBe(true);
      expect(seen.size).toBe(source.size);
    }, 60_000);
  }

  it("keep the hand-checked overrides", async () => {
    const { core } = await load("phosphor");
    const { MagnifyingGlass } = await import("@phosphor-icons/react/dist/csr/MagnifyingGlass");
    expect(core.Search).toBe(MagnifyingGlass);
    // `Delete` is Lucide's backspace key: Hugeicons' "Delete" is a bin, so it keeps Lucide.
    const huge = await load("hugeicons");
    expect(huge.chunks.find(([id]) => id === "d-f")?.[1].Delete).toBeUndefined();
  }, 60_000);
});

describe("icon store", () => {
  const Drawn = () => null;
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    resetIconAppearance();
  });

  it("retries a failing set, then shows it", async () => {
    vi.useFakeTimers();
    let calls = 0;
    registerIconSets({
      tabler: async (): Promise<IconTable> => {
        calls++;
        if (calls < 3) throw new Error("504 Outdated Optimize Dep");
        return { Search: Drawn };
      },
    });
    const done = setIconAppearance("tabler");
    expect(getIconSetStatus()).toEqual({ requested: "tabler", status: "loading" });
    await vi.runAllTimersAsync();
    await done;
    expect(calls).toBe(ICON_RETRY_DELAYS.length + 1);
    expect(getIconSetStatus()).toEqual({ requested: "tabler", status: "ready" });
    expect(getIconAppearance().set).toBe("tabler");
    expect(getIconAppearance().icons?.Search).toBe(Drawn);
  });

  it("reports a set that never loads and keeps the current one", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const loader = vi.fn(() => Promise.reject(new Error("offline")));
    registerIconSets({ remix: loader });
    const done = setIconAppearance("remix");
    await vi.runAllTimersAsync();
    await done;
    expect(loader).toHaveBeenCalledTimes(ICON_RETRY_DELAYS.length + 1);
    expect(getIconSetStatus()).toEqual({ requested: "remix", status: "error" });
    expect(getIconAppearance().set).toBe("lucide");
    expect(warn).toHaveBeenCalledOnce();
  });

  it("loads the chunk of a name outside the core on first use", async () => {
    const chunk = vi.fn(async (): Promise<IconTable> => ({ Zap: Drawn }));
    registerIconSets({
      phosphor: { core: async () => ({ Search: Drawn }), chunks: { "a-b": async () => ({}), "t-z": chunk } },
    });
    await setIconAppearance("phosphor");
    requestIcon("Zap");
    requestIcon("Zap");
    await vi.waitFor(() => expect(getIconAppearance().icons?.Zap).toBe(Drawn));
    expect(chunk).toHaveBeenCalledOnce();
  });
});
