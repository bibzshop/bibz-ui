import { describe, expect, it } from "vitest";

import {
  draftToText,
  findTrigger,
  findTriggerMatch,
  OBJECT,
  type PromptTriggerRule,
  rankTriggerItems,
  toneColor,
} from "@/registry/ai/lib/prompt-mentions";

const rules: PromptTriggerRule[] = [
  { char: "@", allowSpaces: true },
  { char: "/", position: "start", pattern: /^[\p{L}\p{N}:_-]*$/u },
  { char: "#" },
  { char: ":" },
];

describe("findTriggerMatch", () => {
  it("finds a trigger at the start of a word, with what follows it", () => {
    expect(findTriggerMatch("ask #12", rules)).toEqual({ char: "#", start: 4, query: "12" });
    expect(findTriggerMatch(":sm", rules)).toEqual({ char: ":", start: 0, query: "sm" });
  });

  it("ignores a trigger inside a word", () => {
    expect(findTriggerMatch("at 10:30", rules)).toBeUndefined();
    expect(findTriggerMatch("mail me@x", rules)).toBeUndefined();
  });

  it("closes on a space unless the trigger allows spaces", () => {
    expect(findTriggerMatch("see #12 now", rules)).toBeUndefined();
    expect(findTriggerMatch("cc @Ada Love", rules)).toEqual({ char: "@", start: 3, query: "Ada Love" });
    expect(findTriggerMatch("cc @ Ada", rules)).toBeUndefined();
  });

  it("only counts a start trigger at the start of the message", () => {
    expect(findTriggerMatch("/comp", rules)).toEqual({ char: "/", start: 0, query: "comp" });
    expect(findTriggerMatch("open /Users/me", rules)).toBeUndefined();
    expect(findTriggerMatch("/a b", rules)).toBeUndefined();
  });

  it("stops at a chip and at a line break", () => {
    expect(findTriggerMatch(`#1${OBJECT}x`, rules)).toBeUndefined();
    expect(findTriggerMatch("#1\nabc", rules)).toBeUndefined();
  });

  it("knows only the declared characters", () => {
    expect(findTriggerMatch("!deploy", rules)).toBeUndefined();
    expect(findTriggerMatch("!deploy", [...rules, { char: "!" }])).toEqual({ char: "!", start: 0, query: "deploy" });
  });
});

describe("findTrigger (the @ and / shorthand)", () => {
  it("keeps its earlier answers", () => {
    expect(findTrigger("hello @rev")).toEqual({ kind: "mention", start: 6, query: "rev" });
    expect(findTrigger("/review")).toEqual({ kind: "command", start: 0, query: "review" });
    expect(findTrigger("hello /review")).toBeUndefined();
  });
});

describe("rankTriggerItems", () => {
  const items = [
    { id: "1", label: "Crash on save", keywords: ["bug", "503"] },
    { id: "2", label: "Bump the date library" },
    { id: "3", label: "Rename currency" },
  ];

  it("ranks a label prefix first, then a keyword", () => {
    expect(rankTriggerItems(items, "bu").map((i) => i.id)).toEqual(["2", "1"]);
    expect(rankTriggerItems(items, "503").map((i) => i.id)).toEqual(["1"]);
  });

  it("keeps the order when the query is empty, up to the limit", () => {
    expect(rankTriggerItems(items, "", 2).map((i) => i.id)).toEqual(["1", "2"]);
  });
});

describe("tones and text", () => {
  it("maps a tone to its colour role", () => {
    expect(toneColor("warning")).toBe("var(--warning)");
    expect(toneColor("chart-2")).toBe("var(--chart-2)");
    expect(toneColor(undefined)).toBe("var(--muted-foreground)");
  });

  it("writes each chip as its value", () => {
    expect(
      draftToText({
        text: `fix ${OBJECT} in ${OBJECT}`,
        mentions: [
          { id: "a", label: "503", value: "#503" },
          { id: "b", label: "app.tsx" },
        ],
      }),
    ).toBe("fix #503 in @app.tsx");
  });
});
