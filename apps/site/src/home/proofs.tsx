/** The four proofs of the home page: each is one thing the library does, doing it. */
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Run, RunRow, type RunStatus } from "@/registry/ai/ui/run";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import { Code, Moon, RotateCcw, Search, Terminal } from "@/registry/core/lib/icons";
import { applyTheme, type Theme, useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { VirtualList } from "@/registry/data/ui/virtual-list/virtual-list";
import { CodeBlock } from "../code-block";
import { useInView, useReducedMotion } from "../hooks";

/* ------------------------------------------------------------------ themes */

const WORN: readonly SkinId[] = ["clay", "brutalist", "glass", "bitmap"];

/** The same markup under another style; the whole tile is the button that puts it on the site. */
function Worn({ skin, theme, onPick }: { skin: SkinId; theme: Theme; onPick: () => void }) {
  const tile = useRef<HTMLDivElement>(null);
  const name = SKINS.find((s) => s.id === skin)?.name ?? skin;
  const own = useMemo(() => withStyle(theme, skin), [theme, skin]);
  useEffect(() => {
    if (tile.current) applyTheme(tile.current, own);
  }, [own]);
  return (
    <div className="group relative min-w-0">
      <div
        ref={tile}
        inert
        className="flex h-52 flex-col justify-center overflow-hidden bg-background p-5 text-foreground"
      >
        <div className="rounded-(--card-radius) border border-line bg-card p-4 text-card-foreground shadow-md">
          <p className="flex items-center gap-2 text-sm font-semibold type-display">
            <Moon className="size-4 text-muted-foreground" />
            Quiet hours
            <Switch defaultChecked className="ml-auto" tabIndex={-1} />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">22:00 to 07:00, every day</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm">Save</Button>
            <Button size="sm" variant="outline">
              Cancel
            </Button>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onPick}
        className="absolute inset-0 flex cursor-pointer items-end p-0 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="border-t border-r border-line bg-background px-3 py-1.5 font-mono text-xs text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
          Wear {name}
        </span>
      </button>
    </div>
  );
}

function Themes() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
      {WORN.map((skin) => (
        <Worn key={skin} skin={skin} theme={theme} onPick={() => setTheme((t) => withStyle(t, skin))} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ agents */

const STEPS = [
  { icon: <Search />, label: "search_components", detail: "“pick a date”" },
  { icon: <Code />, label: "get_component", detail: "date-picker" },
  { icon: <Terminal />, label: "npx shadcn@latest add @bibz/date-picker", detail: "" },
] as const;

const statusAt = (step: number, i: number): RunStatus => (i < step ? "done" : i === step ? "running" : "queued");

function Agents() {
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, "-15% 0px", true);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const at = reduced ? STEPS.length : step;
  const done = at >= STEPS.length;
  useEffect(() => {
    if (!seen || reduced || step >= STEPS.length) return;
    const id = setTimeout(() => setStep((s) => s + 1), 900);
    return () => clearTimeout(id);
  }, [seen, reduced, step]);
  return (
    <div ref={root} className="border border-line p-4 sm:p-6">
      <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-muted px-3 py-2 text-sm">
        Let people pick a date on the booking form.
      </p>
      <Run className="mt-5">
        {STEPS.map((s, i) => (
          <RunRow key={s.label} static icon={s.icon} label={s.label} detail={s.detail} status={statusAt(at, i)} />
        ))}
      </Run>
      <div className="mt-4 flex min-h-8 items-center gap-3 px-1.5">
        <p
          role="status"
          className={cn(
            "text-sm transition-opacity duration-base motion-reduced:transition-none",
            !done && "opacity-0",
          )}
        >
          {done && "The booking form has a date picker, in your theme."}
        </p>
        {!reduced && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Play again"
            className={cn("ml-auto text-muted-foreground", !done && "invisible")}
            onClick={() => setStep(0)}
          >
            <RotateCcw />
          </Button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- performance */

const COUNT = 50_000;
const COFFEES = ["Yirgacheffe", "Huila", "Sidamo", "Antigua", "Nyeri", "Tarrazú", "Gayo"];
interface Lot {
  id: string;
  coffee: string;
  bags: number;
}
const lotKey = (l: Lot) => l.id;
const renderLot = (l: Lot) => (
  <div className="flex h-10 items-center gap-4 px-4 text-sm tabular-nums">
    <span className="w-16 text-muted-foreground">{l.id}</span>
    <span className="min-w-0 flex-1 truncate">{l.coffee}</span>
    <span>{l.bags} bags</span>
  </div>
);

function Performance() {
  const [lots] = useState<readonly Lot[]>(() =>
    Array.from({ length: COUNT }, (_, i) => ({
      id: String(100_000 + i),
      coffee: COFFEES[(i * 5) % COFFEES.length] ?? "",
      bags: 4 + ((i * 37) % 90),
    })),
  );
  const [rows, setRows] = useState(0);
  const watch = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const count = () => setRows(el.querySelectorAll("[data-slot=virtual-list-row]").length);
    count();
    const seen = new MutationObserver(count);
    seen.observe(el, { childList: true, subtree: true });
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={watch} className="border border-line">
      <VirtualList
        label="Lots"
        items={lots}
        getItemKey={lotKey}
        renderItem={renderLot}
        estimateSize={40}
        className="h-72 bg-background"
      />
      <p className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line px-4 py-2.5 font-mono text-xs text-muted-foreground tabular-nums">
        <span>{COUNT.toLocaleString("en-US")} rows</span>
        <span>
          <span className="text-foreground">{rows}</span> in the page
        </span>
      </p>
    </div>
  );
}

/* ----------------------------------------------------------------- owning */

const WAYS = {
  follow: {
    command: "npx shadcn@latest add @bibz/button",
    code: `"use client";

// Follows @bibzshop/ui: an update of the package updates it.
export * from "@bibzshop/ui/base/ui/button";
`,
  },
  own: {
    command: "npx shadcn@latest add @bibz/button-src",
    code: `"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 …",
  { variants: { variant: { default: "bg-primary …", soft: "bg-primary/10 …" } } },
);
`,
  },
} as const;

function Owning() {
  const [way, setWay] = useState<keyof typeof WAYS>("follow");
  const { command, code } = WAYS[way];
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="How the code comes"
        options={[
          { value: "follow", label: "Follow updates" },
          { value: "own", label: "Own the source" },
        ]}
        value={way}
        onValueChange={setWay}
      />
      <CodeBlock file="terminal.sh" code={command} />
      <div className="min-h-64">
        <CodeBlock file="components/ui/button.tsx" code={code} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- rows */

function Proof({ title, line, children }: { title: string; line: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-6 border-t border-line py-12 sm:py-16 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:py-20">
      <div className="lg:sticky lg:top-32 lg:h-fit">
        <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance type-display sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-[42ch] text-pretty text-muted-foreground">{line}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function Proofs() {
  return (
    <>
      <Proof
        title="One markup, any look"
        line="A theme is plain JSON: style, palette, fonts, icons, motion. No component changes when it does."
      >
        <Themes />
      </Proof>
      <Proof
        title="Your agent knows it"
        line="An MCP server, a skill and llms.txt give it the names, the props and the examples."
      >
        <Agents />
      </Proof>
      <Proof title="Long lists stay quick" line="Scroll it. Only the rows you see are in the page.">
        <Performance />
      </Proof>
      <Proof
        title="The code is yours"
        line="Follow the package and get its fixes, or take the source and change it. One component at a time."
      >
        <Owning />
      </Proof>
    </>
  );
}
