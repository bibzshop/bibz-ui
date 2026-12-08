import { describe, expect, it } from "vitest";
import { ICON_NAMES } from "../registry/core/lib/icons/icons";
import { icons as hugeicons } from "../registry/core/lib/icons/sets/hugeicons";
import { icons as phosphor } from "../registry/core/lib/icons/sets/phosphor";
import { icons as remix } from "../registry/core/lib/icons/sets/remix";
import { icons as tabler } from "../registry/core/lib/icons/sets/tabler";

describe("icon sets", () => {
  it("only map names the module knows", () => {
    const known = new Set<string>(ICON_NAMES);
    for (const set of [tabler, phosphor, hugeicons, remix]) {
      for (const name of Object.keys(set)) expect(known.has(name), name).toBe(true);
    }
  });
  it("cover most of the icons", () => {
    for (const set of [tabler, phosphor, hugeicons]) {
      expect(Object.keys(set).length / ICON_NAMES.length).toBeGreaterThan(0.85);
    }
  });
});
