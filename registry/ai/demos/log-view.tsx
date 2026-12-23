import { useEffect, useState } from "react";

import {
  LogView,
  LogViewContent,
  LogViewCopyButton,
  LogViewToolbar,
  LogViewWrapToggle,
} from "@/registry/ai/ui/log-view/log-view";
import { LogViewSearch } from "@/registry/ai/ui/log-view/log-view-search";
import {
  LogViewElapsed,
  LogViewStatusBar,
  LogViewStatusPath,
  LogViewStatusState,
} from "@/registry/ai/ui/log-view/log-view-status";
import { FolderIcon, GitBranchIcon } from "@/registry/core/lib/icons";

const E = "\u001b[";
const THEMES = ["dark", "narrow", "reduced motion", "touch"];
const CASES = [
  ["button", "keeps its width while loading"],
  ["dialog", "gives the focus back when it closes"],
  ["combobox", "filters as one types, accents ignored"],
  ["calendar", "moves by week with the arrow keys"],
  ["table", "sorts numbers as numbers"],
  ["composer", "sends on Enter, breaks on Shift+Enter"],
  ["toast", "pauses while the pointer is on it"],
  ["tree", "opens a folder with the right arrow"],
  ["chart", "names each series for a screen reader"],
  ["slider", "snaps to its steps"],
  ["sidebar", "remembers that it was folded"],
] as const;
const script = [
  `${E}1m> bibz-ui@0.5.0 test${E}0m`,
  `${E}2m> vitest run${E}0m`,
  "",
  ` ${E}36mRUN${E}0m  v5.1.2 /Users/dev/bibz-ui`,
  "",
  ...Array.from({ length: 60 }, (_, i) => {
    const [file, title] = CASES[i % CASES.length] ?? ["", ""];
    const [name, ms] =
      i < CASES.length ? [title, (i * 7) % 40] : [`${title} (${THEMES[i % THEMES.length]})`, (i * 11) % 60];
    return i === 21 || i === 38 || i === 47
      ? ` ${E}31m✗${E}0m tests/${file}.test.tsx > ${name} ${E}2m(${ms + 90} ms)${E}0m`
      : ` ${E}32m✓${E}0m tests/${file}.test.tsx > ${name} ${E}2m(${ms} ms)${E}0m`;
  }),
  "",
  `${E}33mwarn${E}0m  a demo used a deprecated prop: ${E}1mvariant="ghost-outline"${E}0m in tests/demos.test.tsx — prefer variant="outline" with a quiet tone, which every style supports`,
  "",
  ` ${E}1mTest Files${E}0m  ${E}31m1 failed${E}0m | ${E}32m5 passed${E}0m (6)`,
  `      ${E}1mTests${E}0m  ${E}31m3 failed${E}0m | ${E}32m57 passed${E}0m (60)`,
];

function useStream(total: number, everyMs: number) {
  const [count, setCount] = useState(8);
  useEffect(() => {
    if (count >= total) return;
    const timer = window.setTimeout(() => setCount((n) => n + 1), everyMs);
    return () => window.clearTimeout(timer);
  }, [count, total, everyMs]);
  return count;
}

export default function LogViewDemo() {
  const count = useStream(script.length, 120);
  const [since] = useState(() => Date.now());
  const done = count >= script.length;
  return (
    <LogView lines={script.slice(0, count)} className="h-96 w-[44rem] max-w-full">
      <LogViewToolbar>
        <LogViewSearch />
        <LogViewWrapToggle />
        <LogViewCopyButton />
      </LogViewToolbar>
      <LogViewContent />
      <LogViewStatusBar>
        <LogViewStatusState state={done ? "error" : "running"}>{done ? "Exited 1" : "pnpm test"}</LogViewStatusState>
        <LogViewStatusPath path="~/Dev/bibz-ui" icon={<FolderIcon />} />
        <LogViewStatusPath path="main" icon={<GitBranchIcon />} className="max-sm:hidden" />
        <LogViewElapsed since={since} running={!done} data-end="" />
      </LogViewStatusBar>
    </LogView>
  );
}

const big = Array.from(
  { length: 10_000 },
  (_, i) =>
    `${E}2m${String(i + 1).padStart(5, "0")}${E}0m GET /api/items/${i} ${i % 13 === 0 ? `${E}31m500${E}0m` : `${E}32m200${E}0m`} ${(i * 37) % 900} ms`,
);

export const variants = {
  "10,000 lines": () => (
    <LogView lines={big} lineNumbers className="h-80 w-[44rem] max-w-full">
      <LogViewToolbar>
        <LogViewSearch />
        <LogViewWrapToggle />
        <LogViewCopyButton />
      </LogViewToolbar>
      <LogViewContent />
    </LogView>
  ),
  Wrapped: () => <LogView text={script.join("\n")} defaultWrap className="h-64 w-96 max-w-full" />,
  Empty: () => <LogView lines={[]} className="h-32 w-96 max-w-full" />,
};

export const props = [
  { name: "lines / text", type: "string[] / string", description: "The output; ANSI colour codes are rendered." },
  {
    name: "follow / defaultFollow / onFollowChange",
    type: "boolean",
    default: "true",
    description: "Stay at the end; scrolling up pauses it.",
  },
  { name: "wrap / defaultWrap / onWrapChange", type: "boolean", default: "false" },
  { name: "query / defaultQuery / onQueryChange", type: "string", description: "The search; matches are highlighted." },
  { name: "lineNumbers", type: "boolean", default: "false" },
  { name: "labels", type: "Partial<LogViewLabels>", description: "Every UI text, English by default." },
  { name: "LogViewElapsed", type: "{ since, until?, running? }", description: "A clock that ticks alone." },
  { name: "LogViewStatusState", type: '{ state: "running" | "done" | "error" | "idle" }' },
];
