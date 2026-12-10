/**
 * Pairings & Blocks tab: curated multi-font pairings, a custom Display + Body +
 * Code sandbox, four realistic UI & editorial specimen blocks rendered together
 * in the active pairing, one-click live site application, and copyable install
 * + CSS exports.
 */
import { type CSSProperties, useMemo, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { FONTS, type FontId } from "@/registry/core/lib/fonts";
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Info,
  Shuffle,
  Sparkles,
  Terminal,
  TrendingUp,
  Zap,
} from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { CodeBlock, CopyButton } from "../code-block";
import { FontPicker } from "./controls";
import {
  CURATED_PAIRINGS,
  type FontPairing,
  fontInstallCommand,
  GENRE_SHORT,
  getFont,
  pairingCssSnippet,
  pairingImportSnippet,
  useFontsLoaded,
  useLazyFont,
} from "./data";

export interface ActivePairing {
  readonly display: FontId;
  readonly body: FontId;
  readonly code: FontId;
}

type SpecimenFilter = "all" | "editorial" | "dashboard" | "developer" | "uikit";

function PairingPresetCard({
  pairing,
  active,
  onSelect,
}: {
  pairing: FontPairing;
  active: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const displayReady = useLazyFont(pairing.display, ref);
  const bodyReady = useLazyFont(pairing.body, ref);
  const codeReady = useLazyFont(pairing.code, ref);
  const ready = displayReady && bodyReady && codeReady;

  const displayFont = getFont(pairing.display);
  const bodyFont = getFont(pairing.body);
  const codeFont = getFont(pairing.code);

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        "group flex cursor-pointer flex-col gap-2.5 rounded-(--card-radius) border border-line bg-card p-4 text-left shadow-(--card-shadow) transition-[border-color,background-color,box-shadow] duration-fast hover:border-line-strong hover:bg-surface-raised focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        active && "border-primary bg-surface-raised ring-1 ring-primary/30",
      )}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <Badge variant={active ? "default" : "secondary"} size="sm">
          {pairing.vibe}
        </Badge>
        {active && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
            <Check className="size-3" />
            Active
          </span>
        )}
      </div>

      <div className={cn("space-y-1 transition-opacity duration-base", !ready && "opacity-45")}>
        <p className="text-xl leading-tight font-semibold text-foreground" style={{ fontFamily: displayFont.family }}>
          {pairing.name}
        </p>
        <p
          className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"
          style={{ fontFamily: bodyFont.family }}
        >
          {pairing.description}
        </p>
      </div>

      <div
        className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line/70 pt-2 text-[11px] text-muted-foreground"
        style={{ fontFamily: codeFont.family }}
      >
        <span className="truncate text-foreground/85">{displayFont.name}</span>
        <span aria-hidden="true">/</span>
        <span className="truncate">{bodyFont.name}</span>
        <span aria-hidden="true">/</span>
        <span className="truncate">{codeFont.name}</span>
      </div>
    </button>
  );
}

export function PairingsView({
  pairing,
  onPairingChange,
  onSendToCompare,
}: {
  pairing: ActivePairing;
  onPairingChange: (next: ActivePairing) => void;
  onSendToCompare: (ids: readonly FontId[]) => void;
}) {
  const { theme, setTheme } = useTheme();
  const [blockFilter, setBlockFilter] = useState<SpecimenFilter>("all");
  const [uiTab, setUiTab] = useState("tokens");

  const displayFont = getFont(pairing.display);
  const bodyFont = getFont(pairing.body);
  const codeFont = getFont(pairing.code);

  const loaded = useFontsLoaded([pairing.display, pairing.body, pairing.code]);
  const allLoaded = loaded.has(pairing.display) && loaded.has(pairing.body) && loaded.has(pairing.code);

  const isAppliedToSite =
    theme.fonts.display === pairing.display && theme.fonts.body === pairing.body && theme.fonts.code === pairing.code;

  const activePreset = useMemo(
    () =>
      CURATED_PAIRINGS.find(
        (p) => p.display === pairing.display && p.body === pairing.body && p.code === pairing.code,
      ) ?? null,
    [pairing],
  );

  const installCmd = useMemo(
    () => fontInstallCommand([pairing.display, pairing.body, pairing.code]),
    [pairing.display, pairing.body, pairing.code],
  );
  const cssSnippet = useMemo(
    () => pairingCssSnippet(pairing.display, pairing.body, pairing.code),
    [pairing.display, pairing.body, pairing.code],
  );
  const importSnippet = useMemo(
    () => pairingImportSnippet(pairing.display, pairing.body, pairing.code),
    [pairing.display, pairing.body, pairing.code],
  );

  const applyPairingToSite = () => {
    setTheme((t) => ({
      ...t,
      fonts: {
        display: pairing.display,
        body: pairing.body,
        code: pairing.code,
      },
    }));
  };

  const shufflePairing = () => {
    const displayPool = FONTS.filter((f) => f.genre === "display" || f.genre === "serif" || f.genre === "sans");
    const bodyPool = FONTS.filter((f) => f.genre === "sans" || f.genre === "serif");
    const monoPool = FONTS.filter((f) => f.genre === "mono");
    const pickId = (arr: readonly (typeof FONTS)[number][], fallback: FontId): FontId =>
      (arr[Math.floor(Math.random() * arr.length)]?.id as FontId | undefined) ?? fallback;
    onPairingChange({
      display: pickId(displayPool, pairing.display),
      body: pickId(bodyPool, pairing.body),
      code: pickId(monoPool, pairing.code),
    });
  };

  const scopedVars = {
    "--type-display": displayFont.family,
    "--type-body": bodyFont.family,
    "--type-code": codeFont.family,
    fontFamily: bodyFont.family,
  } as CSSProperties;

  const showBlock = (id: Exclude<SpecimenFilter, "all">) => blockFilter === "all" || blockFilter === id;

  return (
    <div className="space-y-8">
      {/* 1. Curated Pairings Deck */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Curated pairings · {CURATED_PAIRINGS.length}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Click any curated trio to test how Display, Body, and Mono work together across real interface blocks.
            </p>
          </div>
          <Button type="button" size="xs" variant="outline" onClick={shufflePairing}>
            <Shuffle className="size-3" />
            Shuffle trio
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CURATED_PAIRINGS.map((preset) => (
            <PairingPresetCard
              key={preset.id}
              pairing={preset}
              active={activePreset?.id === preset.id}
              onSelect={() =>
                onPairingChange({
                  display: preset.display,
                  body: preset.body,
                  code: preset.code,
                })
              }
            />
          ))}
        </div>
      </section>

      {/* 2. Custom Pairing Sandbox Bar */}
      <section className="rounded-(--card-radius) border border-line bg-surface-sunken/50 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                {activePreset ? activePreset.name : "Custom Pairing Sandbox"}
              </h2>
              <Badge variant={activePreset ? "soft" : "outline"} size="sm">
                {activePreset ? activePreset.vibe : "Custom"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Mix any Display, Body, and Mono face from the catalog — every block below updates instantly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const unique = [...new Set<FontId>([pairing.display, pairing.body, pairing.code])];
                onSendToCompare(unique.length >= 2 ? unique : [pairing.display, "inter"]);
              }}
            >
              <ArrowLeftRight className="size-3.5" />
              Compare these fonts
            </Button>
            <Button type="button" size="sm" variant={isAppliedToSite ? "soft" : "default"} onClick={applyPairingToSite}>
              {isAppliedToSite ? <Check className="size-3.5" /> : <Sparkles className="size-3.5" />}
              {isAppliedToSite ? "Applied to site" : "Apply pairing to site"}
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            {
              role: "display" as const,
              label: "Display / Headings",
              token: "--type-display",
              font: displayFont,
              onChange: (id: FontId) => onPairingChange({ ...pairing, display: id }),
            },
            {
              role: "body" as const,
              label: "Body / Interface",
              token: "--type-body",
              font: bodyFont,
              onChange: (id: FontId) => onPairingChange({ ...pairing, body: id }),
            },
            {
              role: "code" as const,
              label: "Code / Numerals",
              token: "--type-code",
              font: codeFont,
              onChange: (id: FontId) => onPairingChange({ ...pairing, code: id }),
            },
          ].map((slot) => (
            <div key={slot.role} className="space-y-1.5 rounded-md border border-line bg-background p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{slot.label}</span>
                <code className="font-mono text-[11px] text-muted-foreground">{slot.token}</code>
              </div>
              <FontPicker
                value={slot.font.id as FontId}
                onChange={slot.onChange}
                ariaLabel={`Select ${slot.label} font`}
              />
              <div className="flex items-center justify-between pt-0.5 text-[11px] text-muted-foreground">
                <span>{GENRE_SHORT[slot.font.genre]}</span>
                <span className="truncate font-mono">{slot.font.pkg}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Live Multi-Font Specimen Blocks */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Live specimen blocks</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Four real-world compositions combining{" "}
              <strong className="font-medium text-foreground">{displayFont.name}</strong>,{" "}
              <strong className="font-medium text-foreground">{bodyFont.name}</strong>, and{" "}
              <strong className="font-medium text-foreground">{codeFont.name}</strong>.
            </p>
          </div>

          <SegmentedControl<SpecimenFilter>
            label="Filter specimen blocks"
            size="sm"
            value={blockFilter}
            onValueChange={setBlockFilter}
            options={[
              { value: "all", label: "All blocks" },
              { value: "editorial", label: "Editorial" },
              { value: "dashboard", label: "Dashboard" },
              { value: "developer", label: "Developer" },
              { value: "uikit", label: "UI Kit" },
            ]}
          />
        </div>

        <div
          style={scopedVars}
          className={cn(
            "grid gap-4 transition-opacity duration-base",
            blockFilter === "all" ? "lg:grid-cols-2" : "grid-cols-1",
            !allLoaded && "opacity-60",
          )}
        >
          {/* Block 1: Editorial Hero & Article Card */}
          {showBlock("editorial") && (
            <article className="flex flex-col justify-between gap-5 rounded-(--card-radius) border border-line bg-card p-6 shadow-(--card-shadow)">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] tracking-wider text-muted-foreground uppercase"
                    style={{ fontFamily: codeFont.family }}
                  >
                    <BookOpen className="size-3.5" />
                    ISSUE 09 · TYPOGRAPHY · 6 MIN READ
                  </span>
                  <Badge variant="outline" size="sm" style={{ fontFamily: codeFont.family }}>
                    Editorial
                  </Badge>
                </div>

                <h3
                  className="text-3xl leading-[1.06] font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
                  style={{ fontFamily: displayFont.family }}
                >
                  The quiet craft of interfaces that breathe.
                </h3>

                <p className="text-base leading-relaxed text-muted-foreground" style={{ fontFamily: bodyFont.family }}>
                  Great digital products rarely shout. They lean on clear scale contrast between display headlines, calm
                  reading prose, and disciplined monospace accents to guide attention without visual clutter.
                </p>

                <blockquote
                  className="border-l-2 border-primary pl-4 text-lg leading-snug text-foreground/95"
                  style={{ fontFamily: displayFont.family }}
                >
                  “When three typefaces share optical rhythm, every card, table, and dialog feels like it belongs to the
                  same room.”
                </blockquote>

                <p className="text-sm leading-relaxed text-foreground/85" style={{ fontFamily: bodyFont.family }}>
                  Bibz UI maps each role to a semantic token —{" "}
                  <code
                    className="rounded bg-surface-sunken px-1.5 py-0.5 text-xs text-foreground"
                    style={{ fontFamily: codeFont.family }}
                  >
                    --type-display
                  </code>
                  ,{" "}
                  <code
                    className="rounded bg-surface-sunken px-1.5 py-0.5 text-xs text-foreground"
                    style={{ fontFamily: codeFont.family }}
                  >
                    --type-body
                  </code>
                  , and{" "}
                  <code
                    className="rounded bg-surface-sunken px-1.5 py-0.5 text-xs text-foreground"
                    style={{ fontFamily: codeFont.family }}
                  >
                    --type-code
                  </code>{" "}
                  — so switching a pairing updates the entire interface without touching component code.
                </p>
              </div>

              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className="grid size-8 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary"
                    style={{ fontFamily: displayFont.family }}
                  >
                    CL
                  </div>
                  <div className="leading-tight">
                    <p className="text-sm font-medium text-foreground" style={{ fontFamily: bodyFont.family }}>
                      Camille Laurent
                    </p>
                    <p className="text-[11px] text-muted-foreground" style={{ fontFamily: codeFont.family }}>
                      DEC 10, 2026 · DESIGN SYSTEMS
                    </p>
                  </div>
                </div>
                <Button type="button" size="xs" variant="ghost" style={{ fontFamily: bodyFont.family }}>
                  Read essay
                  <ArrowUpRight className="size-3.5" />
                </Button>
              </footer>
            </article>
          )}

          {/* Block 2: Product Dashboard / KPI & Data Card */}
          {showBlock("dashboard") && (
            <article className="flex flex-col justify-between gap-5 rounded-(--card-radius) border border-line bg-card p-6 shadow-(--card-shadow)">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p
                      className="text-[11px] tracking-wider text-muted-foreground uppercase"
                      style={{ fontFamily: codeFont.family }}
                    >
                      WORKSPACE TELEMETRY
                    </p>
                    <h3
                      className="mt-1 text-2xl leading-tight font-semibold text-foreground"
                      style={{ fontFamily: displayFont.family }}
                    >
                      Revenue &amp; Latency
                    </h3>
                  </div>
                  <Badge variant="success" size="sm" dot style={{ fontFamily: codeFont.family }}>
                    LIVE · 30D
                  </Badge>
                </div>

                {/* 3 KPI Stat Cards */}
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    { label: "Monthly recurring", value: "$184.2k", delta: "+18.4%", positive: true },
                    { label: "Availability SLA", value: "99.98%", delta: "+0.04%", positive: true },
                    { label: "Edge p95 latency", value: "142ms", delta: "-12ms", positive: true },
                  ].map((kpi) => (
                    <div key={kpi.label} className="rounded-md border border-line/70 bg-surface-sunken/40 p-3">
                      <p className="text-xs text-muted-foreground" style={{ fontFamily: bodyFont.family }}>
                        {kpi.label}
                      </p>
                      <p
                        className="mt-1 text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums"
                        style={{ fontFamily: displayFont.family }}
                      >
                        {kpi.value}
                      </p>
                      <p
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-success tabular-nums"
                        style={{ fontFamily: codeFont.family }}
                      >
                        <TrendingUp className="size-3" />
                        {kpi.delta}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Mini Breakdown Table */}
                <div className="rounded-md border border-line/70 bg-background/70">
                  <div
                    className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-line/70 px-3 py-2 text-[11px] text-muted-foreground uppercase"
                    style={{ fontFamily: codeFont.family }}
                  >
                    <span>Cluster</span>
                    <span className="text-right">Req/s</span>
                    <span className="text-right">Load</span>
                  </div>
                  {[
                    { name: "eu-west-paris", rps: "14,280", load: 78 },
                    { name: "us-east-virginia", rps: "21,940", load: 64 },
                    { name: "ap-northeast-tokyo", rps: "8,615", load: 42 },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-line/50 px-3 py-2.5 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-medium text-foreground"
                          style={{ fontFamily: bodyFont.family }}
                        >
                          {row.name}
                        </p>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary/80" style={{ width: `${row.load}%` }} />
                        </div>
                      </div>
                      <span
                        className="text-right text-xs text-foreground tabular-nums"
                        style={{ fontFamily: codeFont.family }}
                      >
                        {row.rps}
                      </span>
                      <span
                        className="w-10 text-right text-xs text-muted-foreground tabular-nums"
                        style={{ fontFamily: codeFont.family }}
                      >
                        {row.load}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <footer
                className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted-foreground"
                style={{ fontFamily: bodyFont.family }}
              >
                <span>Tabular figures aligned with {codeFont.name}</span>
                <span style={{ fontFamily: codeFont.family }}>SYNC 00:02s</span>
              </footer>
            </article>
          )}

          {/* Block 3: Developer / Code & Terminal Card */}
          {showBlock("developer") && (
            <article className="flex flex-col justify-between gap-5 rounded-(--card-radius) border border-line bg-card p-6 shadow-(--card-shadow)">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] tracking-wider text-muted-foreground uppercase"
                    style={{ fontFamily: codeFont.family }}
                  >
                    <Code2 className="size-3.5" />
                    DEVELOPER EXPERIENCE
                  </span>
                  <Badge variant="soft" size="sm" style={{ fontFamily: codeFont.family }}>
                    Zero CDN requests
                  </Badge>
                </div>

                <div>
                  <h3
                    className="text-2xl leading-tight font-semibold text-foreground"
                    style={{ fontFamily: displayFont.family }}
                  >
                    Drop-in self-hosted typography
                  </h3>
                  <p
                    className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                    style={{ fontFamily: bodyFont.family }}
                  >
                    Every face ships as a Fontsource package and maps directly to Bibz UI design tokens — no layout
                    shift, no external font servers, full variable weight support.
                  </p>
                </div>

                {/* Code Card */}
                <div className="overflow-hidden rounded-lg border border-line bg-surface-sunken">
                  <div
                    className="flex items-center justify-between border-b border-line px-3 py-1.5 text-[11px] text-muted-foreground"
                    style={{ fontFamily: codeFont.family }}
                  >
                    <span>theme.fonts.ts</span>
                    <span>TypeScript</span>
                  </div>
                  <pre
                    className="overflow-x-auto p-3.5 text-xs leading-relaxed text-foreground"
                    style={{ fontFamily: codeFont.family }}
                  >
                    <code>{`${importSnippet}

export const typography = {
  display: "${displayFont.id}", // ${displayFont.name}
  body:    "${bodyFont.id}", // ${bodyFont.name}
  code:    "${codeFont.id}", // ${codeFont.name}
} as const;`}</code>
                  </pre>
                </div>

                {/* Terminal Strip */}
                <div
                  className="space-y-1.5 rounded-lg border border-line bg-surface-sunken/70 p-3 text-xs"
                  style={{ fontFamily: codeFont.family }}
                >
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Terminal className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate text-foreground">{installCmd}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-success">
                    <CheckCircle2 className="size-3.5 shrink-0" />
                    <span>3 font items resolved · bundled locally in 38ms</span>
                  </div>
                </div>
              </div>

              <footer className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                <Badge variant="outline" size="sm" style={{ fontFamily: codeFont.family }}>
                  {displayFont.name}
                </Badge>
                <Badge variant="outline" size="sm" style={{ fontFamily: codeFont.family }}>
                  {bodyFont.name}
                </Badge>
                <Badge variant="outline" size="sm" style={{ fontFamily: codeFont.family }}>
                  {codeFont.name}
                </Badge>
              </footer>
            </article>
          )}

          {/* Block 4: UI Component Mini-Kit */}
          {showBlock("uikit") && (
            <article className="flex flex-col justify-between gap-5 rounded-(--card-radius) border border-line bg-card p-6 shadow-(--card-shadow)">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] tracking-wider text-muted-foreground uppercase"
                    style={{ fontFamily: codeFont.family }}
                  >
                    <Zap className="size-3.5" />
                    UI COMPONENT MINI-KIT
                  </span>
                  <Badge variant="secondary" size="sm" style={{ fontFamily: bodyFont.family }}>
                    Interactive
                  </Badge>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Mini Pricing Card */}
                  <div className="flex flex-col justify-between gap-4 rounded-(--card-radius) border border-line bg-surface-sunken/35 p-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          className="text-lg font-semibold text-foreground"
                          style={{ fontFamily: displayFont.family }}
                        >
                          Studio Pro
                        </h4>
                        <Badge variant="soft" size="sm" style={{ fontFamily: codeFont.family }}>
                          POPULAR
                        </Badge>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span
                          className="text-3xl font-semibold tracking-tight text-foreground tabular-nums"
                          style={{ fontFamily: displayFont.family }}
                        >
                          $29
                        </span>
                        <span className="text-xs text-muted-foreground" style={{ fontFamily: codeFont.family }}>
                          / seat / mo
                        </span>
                      </div>
                      <p
                        className="text-xs leading-relaxed text-muted-foreground"
                        style={{ fontFamily: bodyFont.family }}
                      >
                        Everything your team needs to publish multi-theme component systems.
                      </p>
                      <ul
                        className="space-y-1.5 pt-1 text-xs text-foreground/90"
                        style={{ fontFamily: bodyFont.family }}
                      >
                        {[
                          "Unlimited style presets",
                          `${FONTS.length} self-hosted Fontsource faces`,
                          "Live theme & token export",
                        ].map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button type="button" size="sm" className="flex-1" style={{ fontFamily: bodyFont.family }}>
                        Upgrade now
                      </Button>
                      <Button type="button" size="sm" variant="outline" style={{ fontFamily: bodyFont.family }}>
                        Docs
                      </Button>
                    </div>
                  </div>

                  {/* Mini Controls Stack */}
                  <div className="flex flex-col justify-between gap-3">
                    <Tabs value={uiTab} onValueChange={setUiTab}>
                      <TabsList size="sm" className="w-full" style={{ fontFamily: bodyFont.family }}>
                        <TabsTrigger value="tokens">Tokens</TabsTrigger>
                        <TabsTrigger value="preview">Form</TabsTrigger>
                      </TabsList>
                      <TabsContent value="tokens" className="mt-2.5 space-y-2.5">
                        <Alert variant="info" style={{ fontFamily: bodyFont.family }}>
                          <Info />
                          <AlertTitle style={{ fontFamily: displayFont.family }}>Pairing ready</AlertTitle>
                          <AlertDescription>
                            Apply this trio globally to inspect every component page in these faces.
                          </AlertDescription>
                        </Alert>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="default" style={{ fontFamily: bodyFont.family }}>
                            Primary
                          </Badge>
                          <Badge variant="success" dot style={{ fontFamily: bodyFont.family }}>
                            Verified
                          </Badge>
                          <Badge variant="warning" style={{ fontFamily: codeFont.family }}>
                            v2.4.0
                          </Badge>
                          <Badge variant="outline" style={{ fontFamily: bodyFont.family }}>
                            Draft
                          </Badge>
                        </div>
                      </TabsContent>
                      <TabsContent value="preview" className="mt-2.5 space-y-2.5">
                        <div className="space-y-1">
                          <label
                            htmlFor="uikit-demo-name"
                            className="text-xs font-medium text-foreground"
                            style={{ fontFamily: bodyFont.family }}
                          >
                            Workspace slug
                          </label>
                          <Input
                            id="uikit-demo-name"
                            defaultValue="bibz-design-studio"
                            className="h-8 text-xs"
                            style={{ fontFamily: codeFont.family }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button type="button" size="xs" style={{ fontFamily: bodyFont.family }}>
                            Save changes
                          </Button>
                          <Button type="button" size="xs" variant="ghost" style={{ fontFamily: bodyFont.family }}>
                            Cancel
                          </Button>
                        </div>
                      </TabsContent>
                    </Tabs>

                    <div className="rounded-md border border-line/70 bg-surface-sunken/40 p-3">
                      <p
                        className="text-[11px] text-muted-foreground uppercase"
                        style={{ fontFamily: codeFont.family }}
                      >
                        TYPE SCALE HIERARCHY
                      </p>
                      <p
                        className="mt-1 truncate text-lg font-semibold text-foreground"
                        style={{ fontFamily: displayFont.family }}
                      >
                        Display · {displayFont.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground" style={{ fontFamily: bodyFont.family }}>
                        Body copy flows smoothly in {bodyFont.name} across forms and menus.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* 4. Export & Install Panel */}
      <section className="space-y-4 rounded-(--card-radius) border border-line bg-surface-sunken/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Install &amp; CSS variables
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Add all fonts in this pairing with one command, import their Fontsource packages, and set the three CSS
              variables.
            </p>
          </div>
          <Button type="button" size="sm" variant={isAppliedToSite ? "soft" : "default"} onClick={applyPairingToSite}>
            {isAppliedToSite ? <Check className="size-3.5" /> : <Sparkles className="size-3.5" />}
            {isAppliedToSite ? "Applied to site" : "Apply pairing to site"}
          </Button>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-line bg-background py-2 pr-2 pl-3.5 font-mono text-xs text-foreground">
          <Terminal className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="flex-1 overflow-x-auto whitespace-nowrap">{installCmd}</span>
          <CopyButton text={installCmd} />
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">CSS custom properties</span>
            <CodeBlock code={cssSnippet} file="fonts.css" dense />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Fontsource imports (once in app entry)</span>
            <CodeBlock code={importSnippet} file="fonts.ts" dense />
          </div>
        </div>
      </section>
    </div>
  );
}
