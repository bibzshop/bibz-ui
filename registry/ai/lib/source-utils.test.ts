import { describe, expect, it } from "vitest";

import { citationIndex, tidyCitations } from "@/registry/ai/lib/source-utils";

describe("tidyCitations", () => {
  it("drops the parentheses around numbered references", () => {
    expect(tidyCitations("for €59 ([1](https://a.com/x)).")).toBe("for €59 [1](https://a.com/x).");
    expect(tidyCitations("fast ([1](https://a.com) [2](https://b.com))")).toBe(
      "fast [1](https://a.com) [2](https://b.com)",
    );
  });

  it("leaves prose links in parentheses alone", () => {
    const text = "the airline (see [their page](https://a.com)) says so";
    expect(tidyCitations(text)).toBe(text);
  });

  it("keeps the citation numbering", () => {
    const sources = [{ url: "https://a.com/x" }];
    expect(citationIndex(tidyCitations("x ([1](https://a.com/x))"), sources).size).toBe(1);
  });
});
